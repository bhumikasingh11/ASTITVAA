import io
import qrcode
from app.config import settings


def build_public_profile_url(public_id: str) -> str:
    base = settings.effective_public_profile_base_url
    return f"{base}/{public_id}"


def generate_qr_bytes(public_id: str) -> bytes:
    url = build_public_profile_url(public_id)
    qr = qrcode.QRCode(box_size=8, border=2)
    qr.add_data(url)
    qr.make(fit=True)
    img = qr.make_image(fill_color="#0F0D0E", back_color="#F5A27F")
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()
