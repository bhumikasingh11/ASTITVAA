"""
Provider-based speech-to-text transcription adapter.

Default provider: Groq Whisper (`whisper-large-v3-turbo`), reusing GROQ_API_KEY.
Optional future provider: External WhisperLiveKit WebSocket service (Apache-2.0)
configured via WHISPERLIVEKIT_WS_URL without pulling PyTorch/FFmpeg into FastAPI.
"""
import io
import logging
from typing import Optional

from app.config import settings

logger = logging.getLogger("astitva.audio")

MAX_AUDIO_BYTES = 10 * 1024 * 1024  # 10 MB
ALLOWED_AUDIO_EXTS = {".webm", ".wav", ".mp3", ".m4a", ".ogg", ".mp4", ".flac"}


def get_audio_config() -> dict:
    groq_ready = bool((settings.GROQ_API_KEY or "").strip())
    wlk_url = (settings.WHISPERLIVEKIT_WS_URL or "").strip()
    return {
        "provider": settings.TRANSCRIPTION_PROVIDER,
        "turn_by_turn_available": groq_ready,
        "streaming_available": bool(wlk_url),
        "whisperlivekit_ws_url": wlk_url or None,
        "model": settings.GROQ_WHISPER_MODEL,
        "max_audio_bytes": MAX_AUDIO_BYTES,
    }


def transcribe_audio_bytes(
    audio_bytes: bytes,
    filename: str = "recording.webm",
    language_hint: Optional[str] = None,
) -> dict:
    """
    Transcribe uploaded audio bytes. Never returns fabricated text.
    """
    key = (settings.GROQ_API_KEY or "").strip()
    if not key:
        return {
            "text": "",
            "language": language_hint or "unknown",
            "provider": "groq_whisper",
            "fallback": True,
            "error": "Voice transcription is not configured on this server (GROQ_API_KEY missing). Please type your message instead.",
        }

    if not audio_bytes:
        return {
            "text": "",
            "language": language_hint or "unknown",
            "provider": "groq_whisper",
            "fallback": True,
            "error": "Empty audio recording received. Please try speaking again.",
        }

    if len(audio_bytes) > MAX_AUDIO_BYTES:
        return {
            "text": "",
            "language": language_hint or "unknown",
            "provider": "groq_whisper",
            "fallback": True,
            "error": "Recording is too large (max 10 MB). Please keep it shorter.",
        }

    # Normalize language hint for Whisper API (expects ISO-639-1 like 'hi' or 'en', omit for Hinglish/auto)
    whisper_lang = None
    if language_hint:
        hl = language_hint.strip().lower()
        if hl.startswith("en"):
            whisper_lang = "en"
        elif hl == "hi":
            whisper_lang = "hi"

    try:
        from groq import Groq

        client = Groq(api_key=key, timeout=25.0)
        bio = io.BytesIO(audio_bytes)
        bio.name = filename or "recording.webm"

        kwargs = {
            "file": bio,
            "model": settings.GROQ_WHISPER_MODEL,
            "response_format": "verbose_json",
            "temperature": 0.0,
        }
        if whisper_lang:
            kwargs["language"] = whisper_lang

        result = client.audio.transcriptions.create(**kwargs)
        text = getattr(result, "text", None)
        if text is None and isinstance(result, dict):
            text = result.get("text", "")
        lang = getattr(result, "language", None)
        if lang is None and isinstance(result, dict):
            lang = result.get("language")

        cleaned = (text or "").strip()
        if not cleaned:
            return {
                "text": "",
                "language": lang or language_hint or "unknown",
                "provider": "groq_whisper",
                "fallback": True,
                "error": "No clear speech detected. Please speak closer to the microphone and retry.",
            }

        return {
            "text": cleaned,
            "language": lang or language_hint or "unknown",
            "provider": "groq_whisper",
            "fallback": False,
            "error": None,
        }
    except Exception as exc:
        logger.exception("Transcription failed: %s", exc)
        return {
            "text": "",
            "language": language_hint or "unknown",
            "provider": "groq_whisper",
            "fallback": True,
            "error": "Could not transcribe audio right now. Please retry or type your message.",
        }
