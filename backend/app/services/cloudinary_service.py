"""
Profile photo storage for the MVP.

Cloudinary has been removed for this MVP (it was not working and is not
required). Photos are written to local disk under /static/uploads and served
via FastAPI's static file mount. This is a temporary/session-scoped storage
mechanism: the photo only needs to survive long enough for the user to
generate/download their Astitva ID PDF (see pdf_service.py, which reads these
files directly off disk to embed the photo). Nothing here talks to any cloud
storage provider.
"""
import os
import uuid

UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "static", "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)


def upload_profile_photo(file_bytes: bytes, filename: str, public_id_hint: str) -> str:
    """Save the uploaded photo to local disk and return its served URL (/static/uploads/...)."""
    ext = os.path.splitext(filename)[1].lower() or ".jpg"
    if ext not in (".jpg", ".jpeg", ".png", ".webp"):
        ext = ".jpg"
    safe_name = f"{public_id_hint}_{uuid.uuid4().hex[:8]}{ext}"
    path = os.path.join(UPLOAD_DIR, safe_name)
    with open(path, "wb") as f:
        f.write(file_bytes)
    return f"/static/uploads/{safe_name}"


def delete_profile_photo(public_id_hint: str) -> None:
    """Best-effort cleanup of any locally stored photo(s) for this profile."""
    if not public_id_hint:
        return
    try:
        for name in os.listdir(UPLOAD_DIR):
            if name.startswith(f"{public_id_hint}_"):
                try:
                    os.remove(os.path.join(UPLOAD_DIR, name))
                except OSError:
                    pass
    except FileNotFoundError:
        pass
