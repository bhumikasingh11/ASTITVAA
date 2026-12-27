"""
Two-way multilingual translation service for Astitva using MyMemory's free API.

Endpoint: https://api.mymemory.translated.net/get
Parameters: q, langpair=source|target, mt=1
No API key or billing account required.

Handles:
- Hindi (hi) <-> English (en) via MyMemory
- Hinglish (hi-Latn) detection & safe handling (never sent as 'auto' or invalid 'hi-Latn|en' pair)
- Safe UTF-8 byte-aware chunking (<= 450 bytes per chunk to stay strictly under MyMemory's 500-byte limit)
- Daily anonymous quota guard (5,000 chars/day UTC) + upstream quota detection
- Short-lived hash-keyed in-memory cache to avoid duplicate API calls
- Privacy-preserving entity masking (URLs, case IDs, emails, Aadhaar-like numbers, phones, amounts, dates, optional names)
- Zero logging of complaint text or personal details
- Honest failure/fallback flags (never claims success if translation failed)
"""
from collections import OrderedDict
from datetime import datetime, timezone
import hashlib
import logging
import re
import threading
import time
from typing import Dict, List, Optional, Tuple

import requests

from app.config import settings

logger = logging.getLogger("astitva.translate")

MYMEMORY_ENDPOINT = "https://api.mymemory.translated.net/get"
MAX_CHUNK_BYTES = 450  # Strict safety margin below MyMemory's 500-byte per-request limit
CACHE_MAX_ENTRIES = 256
CACHE_TTL_SECONDS = 600

DEVANAGARI_RE = re.compile(r"[\u0900-\u097F]")

# High-signal Romanized Hindi (Hinglish) markers — excludes common English words like "the".
HINGLISH_MARKERS = {
    "mera", "meri", "mere", "mujhe", "hum", "hume", "humko", "tum", "aap", "uska", "unki",
    "unhone", "nahi", "nhi", "nahin", "paisa", "paise", "tankhwah", "tankhwa", "vetan",
    "maalik", "malik", "thekedar", "kaam", "bahut", "bohot", "kya", "kaise", "kyu", "kyun",
    "kahan", "kab", "madad", "bachao", "dhamki", "maar", "peet", "mahina", "mahine", "saal",
    "rupaye", "rupay", "rupaiye", "hai", "hain", "tha", "thi", "karo", "karen", "karna",
    "karta", "karti", "gaya", "gayi", "gaye", "raha", "rahi", "rahe", "diya", "diye", "liya",
    "shikayat", "naukri", "chhutti", "haziri", "pichhle", "pichle", "batao", "bataiye",
    "parivaar", "bachcha", "bachche", "ladki", "aurat", "ghar", "sath", "saath", "bina",
    "zyada", "jyada", "thoda", "abhi", "jaldi", "pareshaan", "pareshan", "darr", "de",
    "dega", "dedo", "mila", "mile", "milega", "milta", "rakha", "rakh", "jaane", "jaana",
    "aaj", "kal", "parso", "din", "raat", "subah", "shaam", "waqt", "samay", "jagah",
    "naam", "pata", "mera", "tera", "apna", "apni", "apne", "koi", "kuch", "sab", "yahan",
    "wahan", "aur", "lekin", "magar", "kyunki", "agar", "jab", "tab", "phir", "fir",
    "bahar", "andar", "neeche", "upar", "sirf", "bilkul", "poora", "pura", "baki", "baaki",
}

# Privacy & entity protection patterns — order matters (specific patterns first).
_ENTITY_PATTERNS: List[Tuple[str, re.Pattern]] = [
    ("URL", re.compile(r"https?://[^\s,)>]+")),
    ("EMAIL", re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b")),
    ("CASEID", re.compile(r"\bAST-(?:IND|CASE|\d{4})-\d{4,6}\b")),
    ("AADHAAR", re.compile(r"\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b")),
    ("CURRENCY", re.compile(r"(?:₹|Rs\.?|INR)\s*[\d,]+(?:\.\d{1,2})?|\b[\d,]+(?:\.\d{1,2})?\s*(?:rupees|rupaye|rs\.?|inr)\b", re.IGNORECASE)),
    ("DATE", re.compile(r"\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b|\b\d{4}-\d{2}-\d{2}\b|\b\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{2,4}\b", re.IGNORECASE)),
    ("PHONE", re.compile(r"(?:\+91[\s-]?)?\b[6-9]\d{9}\b|\b\d{10}\b")),
]

_quota_lock = threading.Lock()
_quota_state = {"date": "", "chars_used": 0}

_cache_lock = threading.Lock()
_translation_cache: "OrderedDict[str, Tuple[float, dict]]" = OrderedDict()


def normalize_language_code(code: Optional[str]) -> str:
    if not code:
        return "en"
    c = code.strip().lower()
    if c in ("hinglish", "hi-latn", "hi_latn", "roman-hi"):
        return "hi-Latn"
    if c.startswith("hi"):
        return "hi"
    if c.startswith("en"):
        return "en"
    return c[:10]


def is_translation_configured() -> bool:
    """MyMemory free API requires no API key or billing account."""
    return True


def _get_daily_limit() -> int:
    return int(getattr(settings, "MYMEMORY_DAILY_CHAR_LIMIT", 5000))


def _get_timeout() -> int:
    return int(getattr(settings, "MYMEMORY_TIMEOUT_SECONDS", 10))


def _get_endpoint() -> str:
    return (getattr(settings, "MYMEMORY_API_URL", MYMEMORY_ENDPOINT) or MYMEMORY_ENDPOINT).strip()


def _today_utc() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%d")


def _reserve_quota(char_count: int) -> bool:
    limit = _get_daily_limit()
    today = _today_utc()
    with _quota_lock:
        if _quota_state["date"] != today:
            _quota_state["date"] = today
            _quota_state["chars_used"] = 0
        if _quota_state["chars_used"] + char_count > limit:
            return False
        _quota_state["chars_used"] += char_count
        return True


def get_quota_status() -> dict:
    today = _today_utc()
    limit = _get_daily_limit()
    with _quota_lock:
        used = _quota_state["chars_used"] if _quota_state["date"] == today else 0
    return {"date_utc": today, "chars_used": used, "daily_limit": limit, "remaining": max(0, limit - used)}


def reset_quota_and_cache_for_tests() -> None:
    """Helper for isolated unit tests."""
    with _quota_lock:
        _quota_state["date"] = ""
        _quota_state["chars_used"] = 0
    with _cache_lock:
        _translation_cache.clear()


def _cache_key(text: str, source_lang: str, target_lang: str) -> str:
    digest = hashlib.sha256(f"{source_lang}|{target_lang}|{text}".encode("utf-8")).hexdigest()
    return digest


def _cache_get(key: str) -> Optional[dict]:
    now = time.time()
    with _cache_lock:
        entry = _translation_cache.get(key)
        if not entry:
            return None
        ts, value = entry
        if now - ts > CACHE_TTL_SECONDS:
            _translation_cache.pop(key, None)
            return None
        _translation_cache.move_to_end(key)
        return dict(value)


def _cache_set(key: str, value: dict) -> None:
    with _cache_lock:
        _translation_cache[key] = (time.time(), dict(value))
        _translation_cache.move_to_end(key)
        while len(_translation_cache) > CACHE_MAX_ENTRIES:
            _translation_cache.popitem(last=False)


def protect_entities(text: str, extra_names: Optional[List[str]] = None) -> Tuple[str, Dict[str, str]]:
    """Mask sensitive/structured entities (URLs, emails, IDs, Aadhaar, currency, dates, phones, optional names)."""
    placeholders: Dict[str, str] = {}
    counter = 0
    protected = text

    def _stash(match: re.Match) -> str:
        nonlocal counter
        token = f"__ASTENT{counter}__"
        counter += 1
        placeholders[token] = match.group(0)
        return token

    for _label, pattern in _ENTITY_PATTERNS:
        protected = pattern.sub(_stash, protected)

    if extra_names:
        for name in sorted({n.strip() for n in extra_names if n and len(n.strip()) >= 2}, key=len, reverse=True):
            pat = re.compile(re.escape(name), re.IGNORECASE)
            protected = pat.sub(_stash, protected)

    return protected, placeholders


def restore_entities(text: str, placeholders: Dict[str, str]) -> str:
    """Restore stashed placeholders even if translator alters spacing or casing."""
    restored = text
    for token, original in placeholders.items():
        if token in restored:
            restored = restored.replace(token, original)
        else:
            idx = re.search(r"__\s*astent\s*(\d+)\s*__", token, re.IGNORECASE)
            if idx:
                fuzzy = re.compile(rf"__\s*astent\s*{idx.group(1)}\s*__", re.IGNORECASE)
                restored = fuzzy.sub(lambda _m, val=original: val, restored)
    return restored


def detect_hinglish(text: str) -> bool:
    """Detect Roman-script Hindi (Hinglish) carefully without assuming every Roman message is English."""
    if not text or DEVANAGARI_RE.search(text):
        return False
    tokens = re.findall(r"[a-zA-Z]+", text.lower())
    if not tokens:
        return False
    hits = sum(1 for t in tokens if t in HINGLISH_MARKERS)
    if hits >= 2:
        return True
    if len(tokens) <= 5 and hits >= 1:
        return True
    return False


def detect_language(text: str) -> str:
    """
    Local deterministic language detection (MyMemory provides no detect endpoint).
    Never returns 'auto'. Returns 'hi', 'hi-Latn', 'en', or 'unknown' (for empty input).
    """
    cleaned = (text or "").strip()
    if not cleaned:
        return "unknown"
    if DEVANAGARI_RE.search(cleaned):
        return "hi"
    if detect_hinglish(cleaned):
        return "hi-Latn"
    return "en"


def split_into_utf8_chunks(text: str, max_bytes: int = MAX_CHUNK_BYTES) -> List[str]:
    """
    Split text into chunks guaranteed to be <= max_bytes UTF-8 bytes,
    preferring sentence boundaries (. ! ? । newline), then whitespace boundaries.
    """
    cleaned = text.strip()
    if not cleaned:
        return []
    if len(cleaned.encode("utf-8")) <= max_bytes:
        return [cleaned]

    # Split on sentence terminators while keeping terminators attached
    segments = re.split(r"(?<=[.!?।\n])\s+", cleaned)
    chunks: List[str] = []
    current = ""

    def _flush_word_split(piece: str) -> None:
        nonlocal current
        words = piece.split(" ")
        for w in words:
            candidate = w if not current else f"{current} {w}"
            if len(candidate.encode("utf-8")) <= max_bytes:
                current = candidate
            else:
                if current:
                    chunks.append(current)
                    current = ""
                if len(w.encode("utf-8")) <= max_bytes:
                    current = w
                else:
                    # Extreme fallback: slice a single oversized token safely on UTF-8 boundaries
                    buf = ""
                    for ch in w:
                        if len((buf + ch).encode("utf-8")) > max_bytes:
                            if buf:
                                chunks.append(buf)
                            buf = ch
                        else:
                            buf += ch
                    current = buf

    for seg in segments:
        seg = seg.strip()
        if not seg:
            continue
        candidate = seg if not current else f"{current} {seg}"
        if len(candidate.encode("utf-8")) <= max_bytes:
            current = candidate
        elif len(seg.encode("utf-8")) <= max_bytes:
            if current:
                chunks.append(current)
            current = seg
        else:
            if current:
                chunks.append(current)
                current = ""
            _flush_word_split(seg)

    if current:
        chunks.append(current)
    return chunks


def _mymemory_translate_chunk(
    chunk: str,
    source_lang: str,
    target_lang: str,
    max_retries: int = 1,
) -> Tuple[Optional[str], Optional[str], bool]:
    """
    Translate one UTF-8-bounded chunk via MyMemory GET API.
    Returns (translated_text, error_message, quota_exhausted).
    NEVER passes 'auto' as source language.
    """
    if source_lang not in ("en", "hi") or target_lang not in ("en", "hi"):
        return None, f"Unsupported MyMemory language pair: {source_lang}|{target_lang}", False

    if not _reserve_quota(len(chunk)):
        logger.warning("MyMemory local daily quota guard triggered | pair=%s|%s", source_lang, target_lang)
        return None, "Daily free translation limit reached (5,000 characters/day). Original text preserved.", True

    params = {
        "q": chunk,
        "langpair": f"{source_lang}|{target_lang}",
        "mt": 1,
    }
    timeout = _get_timeout()
    endpoint = _get_endpoint()
    last_err = "Translation request failed."

    for attempt in range(max_retries + 1):
        try:
            resp = requests.get(endpoint, params=params, timeout=timeout)
            if resp.status_code == 429:
                logger.warning("MyMemory HTTP 429 quota exceeded | pair=%s|%s", source_lang, target_lang)
                return None, "Translation quota exhausted (HTTP 429). Please try again later.", True
            resp.raise_for_status()

            payload = resp.json()
            if not isinstance(payload, dict):
                return None, "Invalid response format from translation service.", False

            quota_finished = bool(payload.get("quotaFinished"))
            resp_status = payload.get("responseStatus")
            try:
                status_int = int(resp_status)
            except (TypeError, ValueError):
                status_int = 0

            resp_data = payload.get("responseData")
            translated = resp_data.get("translatedText") if isinstance(resp_data, dict) else None

            if quota_finished or status_int == 429:
                logger.warning("MyMemory upstream quota finished | pair=%s|%s", source_lang, target_lang)
                return None, "Translation daily quota exhausted. Original text preserved.", True

            if isinstance(translated, str) and "MYMEMORY WARNING" in translated.upper():
                logger.warning("MyMemory warning banner returned | pair=%s|%s", source_lang, target_lang)
                return None, "Translation daily quota exhausted. Original text preserved.", True

            if status_int != 200 or not isinstance(translated, str) or not translated.strip():
                logger.warning("MyMemory rejected response | status=%s | pair=%s|%s", resp_status, source_lang, target_lang)
                return None, f"Translation service returned status {resp_status}. Original text preserved.", False

            logger.info("MyMemory chunk translated | pair=%s|%s | bytes=%d", source_lang, target_lang, len(chunk.encode("utf-8")))
            return translated, None, False
        except requests.exceptions.Timeout:
            last_err = "Translation request timed out. Please retry."
            logger.warning("MyMemory timeout attempt %d/%d | pair=%s|%s", attempt + 1, max_retries + 1, source_lang, target_lang)
        except Exception as exc:
            last_err = "Translation request failed. Please retry."
            logger.warning("MyMemory error attempt %d/%d | type=%s | pair=%s|%s", attempt + 1, max_retries + 1, type(exc).__name__, source_lang, target_lang)

        if attempt < max_retries:
            time.sleep(0.25 * (attempt + 1))

    return None, last_err, False


def translate_text(
    text: str,
    target_language: str = "en",
    source_language: Optional[str] = None,
    preserve_names: Optional[List[str]] = None,
    max_retries: int = 1,
) -> dict:
    """
    Two-way translation preserving sensitive entities & numbers.
    Returns dict:
      {
        translated_text,
        detected_source_language,
        fallback,
        failed,
        quota_exhausted,
        provider,
        chunks_used,
        cached,
        error,
        preserved_entities,
      }
    """
    norm_target = normalize_language_code(target_language)
    if not text or not text.strip():
        return {
            "translated_text": text or "",
            "detected_source_language": source_language or "unknown",
            "fallback": False,
            "failed": False,
            "quota_exhausted": False,
            "provider": "mymemory",
            "chunks_used": 0,
            "cached": False,
            "error": None,
            "preserved_entities": [],
        }

    detected = (
        normalize_language_code(source_language)
        if source_language and source_language.lower() not in ("auto", "unknown")
        else detect_language(text)
    )

    # Identical source & target (no API call)
    if detected == norm_target and detected in ("en", "hi", "hi-Latn"):
        return {
            "translated_text": text,
            "detected_source_language": detected,
            "fallback": False,
            "failed": False,
            "quota_exhausted": False,
            "provider": "mymemory",
            "chunks_used": 0,
            "cached": False,
            "error": None,
            "preserved_entities": [],
        }

    protected, placeholders = protect_entities(text, extra_names=preserve_names)
    preserved_vals = list(placeholders.values())

    # Hinglish handling: MyMemory does NOT accept hi-Latn or reliable Romanized Hindi.
    # Never fake a translation or send 'auto' — preserve original cleanly so Groq can handle Hinglish directly.
    if detected == "hi-Latn" or norm_target == "hi-Latn":
        return {
            "translated_text": text,
            "detected_source_language": detected,
            "fallback": True,
            "failed": False,
            "quota_exhausted": False,
            "provider": "mymemory",
            "chunks_used": 0,
            "cached": False,
            "error": "Hinglish (Roman Hindi) cannot be directly converted via MyMemory; original text preserved for AI understanding.",
            "preserved_entities": preserved_vals,
        }

    # Check short-lived hash cache (prevents duplicate calls / saves quota)
    ck = _cache_key(protected, detected, norm_target)
    cached_entry = _cache_get(ck)
    if cached_entry is not None:
        cached_entry["translated_text"] = restore_entities(cached_entry["translated_text"], placeholders)
        cached_entry["cached"] = True
        cached_entry["preserved_entities"] = preserved_vals
        return cached_entry

    chunks = split_into_utf8_chunks(protected, max_bytes=MAX_CHUNK_BYTES)
    translated_parts: List[str] = []
    for chunk in chunks:
        part, err, quota_hit = _mymemory_translate_chunk(
            chunk, source_lang=detected, target_lang=norm_target, max_retries=max_retries
        )
        if err or part is None:
            # Never claim partial/failed translation succeeded
            return {
                "translated_text": text,
                "detected_source_language": detected,
                "fallback": True,
                "failed": True,
                "quota_exhausted": quota_hit,
                "provider": "mymemory",
                "chunks_used": len(translated_parts),
                "cached": False,
                "error": err or "Translation failed.",
                "preserved_entities": preserved_vals,
            }
        translated_parts.append(part)

    joined_protected = " ".join(translated_parts)
    result_for_cache = {
        "translated_text": joined_protected,
        "detected_source_language": detected,
        "fallback": False,
        "failed": False,
        "quota_exhausted": False,
        "provider": "mymemory",
        "chunks_used": len(chunks),
        "cached": False,
        "error": None,
        "preserved_entities": preserved_vals,
    }
    _cache_set(ck, result_for_cache)

    return {
        **result_for_cache,
        "translated_text": restore_entities(joined_protected, placeholders),
    }


def translate_list(items: List[str], target_language: str, source_language: str = "en") -> Tuple[List[str], bool]:
    """Translate list items safely within MyMemory's 500-byte limit."""
    if not items:
        return [], False
    norm_target = normalize_language_code(target_language)
    norm_source = normalize_language_code(source_language)
    if norm_target == norm_source:
        return items, False
    if norm_target == "hi-Latn" or norm_source == "hi-Latn":
        return items, True

    out: List[str] = []
    any_fallback = False
    for it in items:
        r = translate_text(it, target_language=norm_target, source_language=norm_source, max_retries=1)
        out.append(r["translated_text"])
        if r["fallback"]:
            any_fallback = True
            if r.get("quota_exhausted"):
                # Stop burning requests once quota is exhausted
                out.extend(items[len(out):])
                break
    return out, any_fallback


def translate_saathi_payload(ai_response: dict, target_language: str, source_language: str = "en") -> Tuple[dict, dict]:
    """
    Translate user-facing fields of a structured Saathi response into target_language via MyMemory.
    Preserves entities and reports honest fallback/quota metadata.
    """
    norm_target = normalize_language_code(target_language)
    norm_source = normalize_language_code(source_language)
    if norm_target == norm_source or norm_target == "hi-Latn" or norm_source == "hi-Latn":
        return ai_response, {
            "target_language": norm_target,
            "translated": False,
            "fallback": norm_target != norm_source,
            "quota_exhausted": False,
            "error": None,
        }

    out = dict(ai_response)
    any_failed = False
    quota_hit = False
    err_msg = None

    for key in ("reply", "summary", "immediate_safety", "rights_explanation", "safety_note", "support_message"):
        val = out.get(key)
        if isinstance(val, str) and val.strip():
            res = translate_text(val, target_language=norm_target, source_language=norm_source)
            out[key] = res["translated_text"]
            if res["fallback"]:
                any_failed = True
                err_msg = err_msg or res.get("error")
                if res.get("quota_exhausted"):
                    quota_hit = True
                    break

    if not quota_hit:
        for list_key in ("possible_concerns", "support_checklist", "evidence_to_preserve", "follow_up_questions", "next_choices"):
            vals = out.get(list_key)
            if isinstance(vals, list) and vals:
                t_vals, fb = translate_list([str(v) for v in vals], target_language=norm_target, source_language=norm_source)
                out[list_key] = t_vals
                if fb:
                    any_failed = True

    return out, {
        "target_language": norm_target,
        "translated": not any_failed,
        "fallback": any_failed,
        "quota_exhausted": quota_hit,
        "error": err_msg or ("Some sections could not be translated. You can retry." if any_failed else None),
    }
