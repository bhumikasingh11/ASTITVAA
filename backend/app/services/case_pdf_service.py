"""
ReportLab PDF generator for Astitva Case Reports.

Always prints a prominent notice distinguishing internal Astitva tracking from
an official government / police grievance filing.
"""
import io
import textwrap
from datetime import datetime
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas

BG_HEADER = HexColor("#191516")
ACCENT = HexColor("#F28B7B")
PEACH = HexColor("#F5A27F")
DARK_TEXT = HexColor("#1E1A1B")
MUTED = HexColor("#5C5355")
NOTICE_BG = HexColor("#FFF1ED")
NOTICE_BORDER = HexColor("#E86A6A")
LINE = HexColor("#E5DCD9")


def _draw_wrapped(c: canvas.Canvas, text: str, x: float, y: float, width_chars: int, font: str = "Helvetica", size: int = 9.5, leading: float = 13.5, color=DARK_TEXT, min_y: float = 55) -> float:
    c.setFont(font, size)
    c.setFillColor(color)
    for para in (text or "").splitlines() or [""]:
        lines = textwrap.wrap(para, width=width_chars) or [""]
        for line in lines:
            if y < min_y:
                c.showPage()
                y = A4[1] - 50
                c.setFont(font, size)
                c.setFillColor(color)
            c.drawString(x, y, line)
            y -= leading
    return y


def generate_case_pdf(case_obj, owner_name: str, evidence_list: list, updates_list: list) -> bytes:
    buf = io.BytesIO()
    page_w, page_h = A4
    c = canvas.Canvas(buf, pagesize=A4)

    # Header band
    c.setFillColor(BG_HEADER)
    c.rect(0, page_h - 86, page_w, 86, fill=1, stroke=0)
    c.setFillColor(PEACH)
    c.setFont("Helvetica-Bold", 18)
    c.drawString(42, page_h - 38, "ASTITVA")
    c.setFillColor(HexColor("#F5EDE9"))
    c.setFont("Helvetica", 9.5)
    c.drawString(42, page_h - 54, "Worker Rights, Safety & Protection Platform — Case Record")
    c.setFillColor(ACCENT)
    c.setFont("Helvetica-Bold", 12)
    c.drawRightString(page_w - 42, page_h - 38, case_obj.case_code)
    c.setFillColor(HexColor("#F5EDE9"))
    c.setFont("Helvetica", 9)
    c.drawRightString(page_w - 42, page_h - 54, f"Status: {(case_obj.status or 'draft').replace('_', ' ').title()}")

    y = page_h - 108

    # Important disclaimer box
    c.setFillColor(NOTICE_BG)
    c.setStrokeColor(NOTICE_BORDER)
    c.setLineWidth(0.8)
    c.roundRect(42, y - 34, page_w - 84, 38, 6, fill=1, stroke=1)
    c.setFillColor(HexColor("#9C2A2A"))
    c.setFont("Helvetica-Bold", 8.5)
    c.drawString(52, y - 12, "IMPORTANT — INTERNAL TRACKING ONLY")
    c.setFont("Helvetica", 8)
    c.setFillColor(DARK_TEXT)
    c.drawString(52, y - 24, "This PDF is an internal Astitva record. It has NOT been submitted to any government portal, labour office, or police station.")
    y -= 56

    # Metadata block
    c.setFillColor(DARK_TEXT)
    c.setFont("Helvetica-Bold", 13)
    y = _draw_wrapped(c, case_obj.title or "Untitled Case", 42, y, 72, font="Helvetica-Bold", size=13, leading=17)
    y -= 6

    meta_pairs = [
        ("Case ID", case_obj.case_code),
        ("Submitted By", owner_name or "Astitva Member"),
        ("Pathway", (case_obj.pathway or "unsure").title()),
        ("Category", case_obj.category),
        ("Priority", (case_obj.priority or "normal").title()),
        ("Location", case_obj.location_text or "Not specified"),
        ("Incident Date", case_obj.incident_date or "Not specified"),
        ("Employer / Party", case_obj.respondent_name or "Not specified"),
        ("Amount Disputed", case_obj.amount_disputed or "Not specified"),
        ("Created", case_obj.created_at.strftime("%Y-%m-%d %H:%M UTC") if case_obj.created_at else "-"),
        ("Submitted", case_obj.submitted_at.strftime("%Y-%m-%d %H:%M UTC") if case_obj.submitted_at else "Not yet submitted"),
    ]
    for label, val in meta_pairs:
        if y < 65:
            c.showPage()
            y = page_h - 50
        c.setFont("Helvetica-Bold", 8.5)
        c.setFillColor(MUTED)
        c.drawString(42, y, f"{label}:")
        c.setFont("Helvetica", 9)
        c.setFillColor(DARK_TEXT)
        c.drawString(145, y, str(val)[:85])
        y -= 13.5

    # Description
    y -= 10
    c.setStrokeColor(LINE)
    c.line(42, y, page_w - 42, y)
    y -= 18
    c.setFont("Helvetica-Bold", 10.5)
    c.setFillColor(DARK_TEXT)
    c.drawString(42, y, "Complaint Summary / Description")
    y -= 15
    y = _draw_wrapped(c, case_obj.description or "", 42, y, 92)

    # Draft letter if present
    if case_obj.draft_text:
        y -= 12
        if y < 90:
            c.showPage()
            y = page_h - 50
        c.setStrokeColor(LINE)
        c.line(42, y, page_w - 42, y)
        y -= 18
        c.setFont("Helvetica-Bold", 10.5)
        c.setFillColor(DARK_TEXT)
        c.drawString(42, y, "Prepared Application / Complaint Draft")
        y -= 15
        y = _draw_wrapped(c, case_obj.draft_text, 42, y, 92)

    # Evidence manifest
    y -= 12
    if y < 80:
        c.showPage()
        y = page_h - 50
    c.setStrokeColor(LINE)
    c.line(42, y, page_w - 42, y)
    y -= 18
    c.setFont("Helvetica-Bold", 10.5)
    c.setFillColor(DARK_TEXT)
    c.drawString(42, y, f"Supporting Evidence Manifest ({len(evidence_list)} file(s))")
    y -= 15
    if not evidence_list:
        y = _draw_wrapped(c, "No supporting files uploaded.", 42, y, 92, color=MUTED)
    else:
        for ev in evidence_list:
            line = f"- {ev.original_filename} ({ev.mime_type}, {ev.file_size} bytes) | SHA-256: {ev.sha256_hash[:24]}..."
            y = _draw_wrapped(c, line, 42, y, 92, size=8.5, leading=12)

    # Updates / Timeline (non-internal only for user PDF)
    public_updates = [u for u in updates_list if not getattr(u, "is_internal", False)]
    y -= 12
    if y < 80:
        c.showPage()
        y = page_h - 50
    c.setStrokeColor(LINE)
    c.line(42, y, page_w - 42, y)
    y -= 18
    c.setFont("Helvetica-Bold", 10.5)
    c.setFillColor(DARK_TEXT)
    c.drawString(42, y, f"Case Timeline ({len(public_updates)} event(s))")
    y -= 15
    for u in public_updates:
        ts = u.created_at.strftime("%Y-%m-%d %H:%M") if u.created_at else ""
        header = f"[{ts}] {u.update_type.replace('_', ' ').title()} ({u.author_role})"
        if u.new_status:
            header += f" -> {u.new_status.replace('_', ' ').title()}"
        y = _draw_wrapped(c, header, 42, y, 92, font="Helvetica-Bold", size=8.5, leading=11.5)
        y = _draw_wrapped(c, u.message or "", 52, y, 88, size=8.5, leading=11.5, color=MUTED)
        y -= 4

    # Footer
    c.setFont("Helvetica", 7.5)
    c.setFillColor(MUTED)
    c.drawString(42, 26, f"Generated by Astitva on {datetime.utcnow().strftime('%Y-%m-%d %H:%M UTC')} | For verified official support visit https://nalsa.gov.in/ or call 15100 (Emergency: 112)")

    c.showPage()
    c.save()
    buf.seek(0)
    return buf.getvalue()
