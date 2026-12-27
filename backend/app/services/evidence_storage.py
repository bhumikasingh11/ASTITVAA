"""
Private, authenticated evidence storage service.

SECURITY RULES:
- Files are stored inside settings.PRIVATE_UPLOAD_DIR — completely OUTSIDE /static.
- Never served without a JWT + ownership/admin check via /api/cases/{id}/evidence/{ev_id}.
- Validates extension, MIME type, magic bytes, and size limit (5 MB).
- Computes SHA-256 hash so original evidence integrity is verifiable and AI never alters it.
"""
import hashlib
import os
import uuid
from typing import Tuple

from app.config import settings

MAX_EVIDENCE_BYTES = 5 * 1024 * 1024  # 5 MB
MAX_EVIDENCE_PER_CASE = 10

ALLOWED_EVIDENCE_TYPES = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
    ".pdf": "application/pdf",
}

ALLOWED_MIME_TYPES = set(ALLOWED_EVIDENCE_TYPES.values())


def _matches_magic_bytes(content: bytes, expected_mime: str) -> bool:
    if len(content) < 12:
        return False
    if expected_mime == "image/jpeg":
        return content[:3] == b"\xff\xd8\xff"
    if expected_mime == "image/png":
        return content[:8] == b"\x89PNG\r\n\x1a\n"
    if expected_mime == "image/webp":
        return content[:4] == b"RIFF" and content[8:12] == b"WEBP"
    if expected_mime == "application/pdf":
        return content[:5] == b"%PDF-"
    return False


def _ensure_private_root() -> str:
    root = os.path.abspath(settings.PRIVATE_UPLOAD_DIR)
    os.makedirs(root, exist_ok=True)
    return root


def validate_evidence_bytes(content: bytes, filename: str, declared_mime: str) -> Tuple[str, str]:
    """Validate file size, extension, declared MIME, and magic bytes. Returns (ext, canonical_mime)."""
    if not content:
        raise ValueError("Uploaded file is empty.")
    if len(content) > MAX_EVIDENCE_BYTES:
        raise ValueError("Evidence file must be smaller than 5 MB.")

    ext = os.path.splitext(filename or "")[1].lower()
    if ext not in ALLOWED_EVIDENCE_TYPES:
        raise ValueError("Only JPG, PNG, WEBP images or PDF documents are allowed.")

    canonical_mime = ALLOWED_EVIDENCE_TYPES[ext]
    if declared_mime and declared_mime.lower() not in ALLOWED_MIME_TYPES:
        raise ValueError("Invalid file content type.")

    if not _matches_magic_bytes(content, canonical_mime):
        raise ValueError("File contents do not match the declared image/PDF format.")

    return ext, canonical_mime


def save_private_evidence(case_id: str, content: bytes, original_filename: str, declared_mime: str) -> dict:
    ext, canonical_mime = validate_evidence_bytes(content, original_filename, declared_mime)
    sha256 = hashlib.sha256(content).hexdigest()

    root = _ensure_private_root()
    case_dir = os.path.normpath(os.path.join(root, "cases", os.path.basename(case_id)))
    if not case_dir.startswith(root):
        raise ValueError("Invalid storage path.")
    os.makedirs(case_dir, exist_ok=True)

    safe_name = f"{uuid.uuid4().hex}{ext}"
    abs_path = os.path.normpath(os.path.join(case_dir, safe_name))
    if not abs_path.startswith(case_dir):
        raise ValueError("Invalid target file path.")

    with open(abs_path, "wb") as f:
        f.write(content)

    rel_path = os.path.relpath(abs_path, root)
    safe_original = os.path.basename(original_filename or f"evidence{ext}")[:250]
    return {
        "original_filename": safe_original,
        "stored_path": rel_path,
        "mime_type": canonical_mime,
        "file_size": len(content),
        "sha256_hash": sha256,
    }


def resolve_private_evidence_path(rel_path: str) -> str:
    root = _ensure_private_root()
    abs_path = os.path.normpath(os.path.join(root, rel_path))
    if not abs_path.startswith(root):
        raise ValueError("Path traversal blocked.")
    if not os.path.isfile(abs_path):
        raise FileNotFoundError("Evidence file not found on storage.")
    return abs_path
