import re
from typing import List, Optional

# Simple static blocklist; extend as needed
_BLOCKED_TERMS: List[str] = [
    "fuck",
    "shit",
    "damn",
    "bastard",
    "asshole",
    "cunt",
]

# Regex patterns for disallowed personal data (kept simple/best-effort for the MVP)
_EMAIL_REGEX = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")
_PHONE_REGEX = re.compile(r"\b\d{7,}\b")  # any sequence of 7+ digits

# Community content must be plain text: normal words, basic punctuation, and the
# specifically-supported characters { } : ' " plus emojis. We enforce this with a
# denylist on angle brackets (and a couple of other script-injection vectors)
# rather than a strict allowlist, so ordinary punctuation, regional-language
# text, and emojis all keep working - this is what actually prevents someone
# from submitting an HTML/script tag.
_DISALLOWED_PATTERN = re.compile(r"[<>]|javascript:|on\w+\s*=")


def _contains_blocked_term(text: str) -> bool:
    """Return True if any blocked term appears in the text (case-insensitive)."""
    lowered = text.lower()
    for term in _BLOCKED_TERMS:
        if term in lowered:
            return True
    return False


def _contains_email_or_phone(text: str) -> bool:
    """Detect email addresses or phone-number-like strings.
    Returns True if such patterns are found.
    """
    if _EMAIL_REGEX.search(text):
        return True
    if _PHONE_REGEX.search(text):
        return True
    return False


def has_disallowed_characters(text: str) -> bool:
    """Return True if the text contains characters/patterns we don't allow
    (HTML tags, inline event handlers, javascript: URLs). This is what stops
    obvious XSS/script injection from being stored.
    """
    return bool(_DISALLOWED_PATTERN.search(text))


def word_count(text: str) -> int:
    """Count words in the text (whitespace-separated tokens)."""
    return len(text.strip().split())


def is_content_allowed(text: str, *, max_length: int = 300, max_words: Optional[int] = None) -> bool:
    """Validate user-generated content for community issues / responses.

    Checks performed:
    * Non-empty after stripping whitespace.
    * Length does not exceed ``max_length`` characters.
    * Word count does not exceed ``max_words`` (if provided).
    * No disallowed characters (HTML/script injection vectors).
    * No blocked profanity terms.
    * No email addresses or phone numbers (to protect privacy).

    Returns ``True`` if the content passes all checks, otherwise ``False``.
    """
    if not isinstance(text, str):
        return False
    stripped = text.strip()
    if not stripped:
        return False
    if len(stripped) > max_length:
        return False
    if max_words is not None and word_count(stripped) > max_words:
        return False
    if has_disallowed_characters(stripped):
        return False
    if _contains_blocked_term(stripped):
        return False
    if _contains_email_or_phone(stripped):
        return False
    return True
