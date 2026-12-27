import io
import os
import requests
from reportlab.lib.pagesizes import letter
from reportlab.lib.units import mm
from reportlab.lib.colors import HexColor
from reportlab.pdfgen import canvas
from reportlab.lib.utils import ImageReader

from app.services.qr_service import generate_qr_bytes, build_public_profile_url

# Root of the local static file storage (see cloudinary_service.py) so that
# locally-stored profile photos (served at /static/uploads/...) can be read
# straight off disk instead of over HTTP.
STATIC_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "static")

BG = HexColor("#0F0D0E")
SURFACE = HexColor("#191516")
ELEVATED = HexColor("#231D1E")
SUNSET_RED = HexColor("#E86A6A")
CORAL = HexColor("#F28B7B")
PEACH = HexColor("#F5A27F")
ORANGE = HexColor("#F2A65A")
TEXT_LIGHT = HexColor("#F5EDE9")


def _fetch_image(url: str):
    if not url:
        return None
    try:
        if url.startswith("/static/"):
            # Locally-stored photo (this MVP's storage mechanism) - read directly
            # off disk rather than making an HTTP request back to ourselves.
            local_path = os.path.join(STATIC_DIR, url[len("/static/"):])
            local_path = os.path.normpath(local_path)
            if not local_path.startswith(os.path.normpath(STATIC_DIR)):
                return None  # guard against path traversal
            if not os.path.isfile(local_path):
                return None
            with open(local_path, "rb") as f:
                return ImageReader(io.BytesIO(f.read()))
        if url.startswith("/"):
            return None  # some other relative path we can't resolve, skip embedding
        resp = requests.get(url, timeout=8)
        resp.raise_for_status()
        return ImageReader(io.BytesIO(resp.content))
    except Exception:
        return None


def generate_id_pdf(profile: dict) -> bytes:
    """
    profile keys: full_name, astitva_id, public_id, primary_occupation,
    years_experience, current_city, profile_photo_url, skills, experiences
    """
    buf = io.BytesIO()
    page_w, page_h = 260, 440
    c = canvas.Canvas(buf, pagesize=(page_w, page_h))

    # Background
    c.setFillColor(BG)
    c.rect(0, 0, page_w, page_h, fill=1, stroke=0)

    # Card surface
    margin = 14
    card_x, card_y = margin, margin
    card_w, card_h = page_w - 2 * margin, page_h - 2 * margin
    c.setFillColor(SURFACE)
    c.roundRect(card_x, card_y, card_w, card_h, 14, fill=1, stroke=0)

    # Sunset accent bar at top
    c.setFillColor(SUNSET_RED)
    c.roundRect(card_x, card_y + card_h - 10, card_w, 10, 5, fill=1, stroke=0)

    # Brand
    c.setFillColor(PEACH)
    c.setFont("Helvetica-Bold", 16)
    c.drawString(card_x + 16, card_y + card_h - 32, "ASTITVA")
    c.setFillColor(TEXT_LIGHT)
    c.setFont("Helvetica", 8)
    c.drawString(card_x + 16, card_y + card_h - 43, "DIGITAL WORKER IDENTITY")

    # Photo + Name block
    photo_size = 64
    photo_x = card_x + 16
    photo_y = card_y + card_h - 54 - photo_size
    c.setFillColor(ELEVATED)
    c.roundRect(photo_x, photo_y, photo_size, photo_size, 10, fill=1, stroke=0)
    full_name = (profile.get("full_name") or "Astitva Member").strip()
    img = _fetch_image(profile.get("profile_photo_url") or "")
    if img:
        try:
            c.drawImage(img, photo_x + 2, photo_y + 2, photo_size - 4, photo_size - 4, preserveAspectRatio=True, mask="auto")
        except Exception:
            img = None
    if not img:
        c.setFillColor(PEACH)
        c.setFont("Helvetica-Bold", 22)
        c.drawCentredString(photo_x + photo_size / 2, photo_y + photo_size / 2 - 7, full_name[:1].upper())

    info_x = photo_x + photo_size + 12
    info_y = photo_y + photo_size - 12
    c.setFillColor(TEXT_LIGHT)
    c.setFont("Helvetica-Bold", 12)
    c.drawString(info_x, info_y, full_name[:20])

    c.setFont("Helvetica", 9)
    c.setFillColor(CORAL)
    info_y -= 13
    occupation = (profile.get("primary_occupation") or "Worker").strip()
    c.drawString(info_x, info_y, occupation[:24])
    info_y -= 12

    if profile.get("years_experience") is not None:
        c.setFillColor(TEXT_LIGHT)
        c.setFont("Helvetica", 8)
        c.drawString(info_x, info_y, f"{profile['years_experience']} yrs experience")
        info_y -= 11

    if profile.get("current_city"):
        c.setFillColor(TEXT_LIGHT)
        c.setFont("Helvetica", 8)
        c.drawString(info_x, info_y, str(profile["current_city"])[:24])

    cursor_y = photo_y - 16

    # Skills section
    skills = [str(s).strip() for s in (profile.get("skills") or []) if str(s).strip()]
    if skills:
        c.setFillColor(PEACH)
        c.setFont("Helvetica-Bold", 8)
        c.drawString(card_x + 16, cursor_y, "SKILLS")
        cursor_y -= 11
        c.setFillColor(TEXT_LIGHT)
        c.setFont("Helvetica", 8)
        skills_text = " • ".join(skills[:5])
        c.drawString(card_x + 16, cursor_y, skills_text[:42])
        cursor_y -= 16

    # Work Experience section
    experiences = profile.get("experiences") or []
    if experiences:
        c.setFillColor(PEACH)
        c.setFont("Helvetica-Bold", 8)
        c.drawString(card_x + 16, cursor_y, "WORK EXPERIENCE")
        cursor_y -= 11
        for exp in experiences[:3]:
            title = str(exp.get("job_title") or "").strip()
            org = str(exp.get("organization") or "").strip()
            dur = str(exp.get("duration") or "").strip()
            if not title:
                continue
            line = title
            if org:
                line += f" — {org}"
            if dur:
                line += f" ({dur})"
            c.setFillColor(TEXT_LIGHT)
            c.setFont("Helvetica", 8)
            c.drawString(card_x + 16, cursor_y, line[:42])
            cursor_y -= 11
        cursor_y -= 4

    # Footer: Astitva ID + QR code
    c.setFillColor(TEXT_LIGHT)
    c.setFont("Helvetica", 7)
    c.drawString(card_x + 16, card_y + 52, "ASTITVA ID")
    c.setFillColor(ORANGE)
    c.setFont("Helvetica-Bold", 11)
    c.drawString(card_x + 16, card_y + 38, str(profile.get("astitva_id") or ""))

    # QR code
    qr_bytes = generate_qr_bytes(profile.get("public_id", ""))
    qr_img = ImageReader(io.BytesIO(qr_bytes))
    qr_size = 64
    c.drawImage(qr_img, card_x + card_w - qr_size - 16, card_y + 24, qr_size, qr_size)

    c.setFillColor(TEXT_LIGHT)
    c.setFont("Helvetica", 6)
    url = build_public_profile_url(profile.get("public_id", ""))
    c.drawString(card_x + 16, card_y + 14, url[:58])

    c.showPage()
    c.save()
    buf.seek(0)
    return buf.getvalue()
