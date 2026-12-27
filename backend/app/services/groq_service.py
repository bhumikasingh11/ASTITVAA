"""
Astitva Saathi AI Service — Worker, Woman, Child & Protection Assistant for India.

Strict grounding rules:
- Never invents legal section numbers, government schemes, NGO contacts, or phone numbers.
- Filters all returned official_references against VERIFIED_SOURCE_URLS / VERIFIED_HELPLINES.
- Uses safe, respectful, plain language.
- Supports multi-turn context, pathway guidance, Hinglish output, and complaint draft generation.
"""
import json
import logging
from typing import List, Optional

from app.config import settings
from app.data.verified_resources import (
    VERIFIED_HELPLINES,
    filter_verified_references,
    get_relevant_acts,
)
from app.schemas.saathi import SaathiAIResponse, SaathiComplaintDraft

logger = logging.getLogger("astitva.groq")

ALLOWED_CATEGORIES = [
    "Unpaid Wages / Payment",
    "Workplace Exploitation",
    "Unsafe Workplace / Accident",
    "Employment Dispute / Termination",
    "Workplace Harassment",
    "Harassment / Abuse",
    "Physical Assault / Violence",
    "Threats / Bullying",
    "Child Safety / Exploitation",
    "Discrimination",
    "Other",
]

PATHWAY_GUIDANCE = {
    "worker": "The user selected the WORKER pathway. Focus on wages, safety, contracts/attendance proof, labour offices, and NALSA legal aid.",
    "woman": "The user selected the WOMAN pathway. Be especially trauma-informed, prioritize personal safety, Women Helpline 181, POSH Act (if workplace), Domestic Violence Act (if household), and legal aid.",
    "child": "The user selected the CHILD pathway. Prioritize immediate child protection, Child Helpline 1098, Emergency 112, POCSO/Child Labour protections if relevant, and trusted safe adults/authorities.",
    "unsure": "The user selected NOT SURE. Gently clarify what is happening and who is affected without overwhelming them.",
}


def _verified_context_block(pathway: str, category_hint: Optional[str]) -> str:
    acts = get_relevant_acts(pathway=pathway, category=category_hint or "")
    act_lines = "\n".join(
        f"- {a['name']}: {a['summary']} (Source: {a['source_url']})" for a in acts
    )
    helpline_lines = "\n".join(f"- {num}: {label}" for num, label in VERIFIED_HELPLINES.items())
    return f"""VERIFIED INDIAN SOURCES YOU MAY REFERENCE (DO NOT invent any other laws, section numbers, URLs, or phone numbers):
Acts:
{act_lines}

Verified National Helplines:
{helpline_lines}"""


def _build_system_prompt(pathway: str, category_hint: Optional[str], response_language: str) -> str:
    lang_instruction = "Write ALL user-facing text values in clear, simple English."
    if response_language == "hi-Latn":
        lang_instruction = (
            "Write ALL user-facing text values in simple, respectful HINGLISH (Hindi written in Roman/English letters, "
            "easy for Indian workers to read). Keep names, dates, phone numbers, ₹ amounts, and URLs EXACTLY unchanged."
        )
    elif response_language == "hi":
        lang_instruction = (
            "Write clear, simple English in JSON; a verified translation layer will translate it to Hindi. "
            "Keep names, dates, phone numbers, ₹ amounts, and URLs intact."
        )

    return f"""You are Astitva Saathi, a calm, respectful Worker Rights, Safety and Protection assistant for India.
{PATHWAY_GUIDANCE.get(pathway, PATHWAY_GUIDANCE['unsure'])}

LANGUAGE RULE:
{lang_instruction}

SAFETY & GROUNDING RULES:
- You are NOT a lawyer and do NOT provide guaranteed legal outcomes or definitive legal verdicts.
- Never invent section numbers, penalties, deadlines, court orders, government schemes, NGO contacts, phone numbers, or URLs.
- Only cite Acts, URLs, and helplines explicitly listed in the VERIFIED section below.
- Never blame, shame, or confront the user. Use short, clear sentences.
- If the user describes immediate physical danger, assault, violence, suicidal crisis, trafficking, or a child in immediate danger:
  set "urgency": "emergency", put safety FIRST, mention emergency helpline 112 (and 181 for women or 1098 for children when appropriate).
- Preserve EXACT names, dates, phone numbers, and monetary amounts mentioned by the user.
- Ask 1-3 short, contextual follow-up questions if key details are still missing (e.g., months/amount unpaid, location/city, date, records/messages, whether they are safe right now).
- Never claim a complaint has been filed with the government.

{_verified_context_block(pathway, category_hint)}

Return ONLY one valid JSON object with EXACTLY these keys:
{{
  "reply": "Warm, direct 2-4 sentence response answering the user's latest message",
  "summary": "Short 1-3 sentence empathetic understanding of the overall situation",
  "category": "One of: {', '.join(ALLOWED_CATEGORIES)}",
  "urgency": "normal | urgent | emergency",
  "possible_concerns": ["1-3 short concerns grounded in what the user said"],
  "immediate_safety": "Clear immediate safety guidance",
  "rights_explanation": "Simple, cautious explanation of potentially relevant verified rights/laws (say 'may be relevant', never guarantee outcomes)",
  "support_checklist": ["3-5 short practical steps"],
  "evidence_to_preserve": ["relevant records/messages/photos/dates/witnesses, or empty list"],
  "follow_up_questions": ["1-3 concise questions to gather missing details"],
  "help_type": "e.g. Labour support / Legal aid / Women support / Child protection / Emergency safety",
  "safety_note": "When to seek immediate official/professional help",
  "next_choices": ["2-4 short buttons the user can tap next, including 'Draft a complaint for me'"],
  "official_references": [
    {{"type": "phone|website", "name": "Verified name", "description": "Short note", "url": "verified URL or empty", "phone": "112|181|1098|15100 or null"}}
  ],
  "support_mood": "fear | distress | workplace | financial | assault | encouragement | general",
  "support_message": "1-2 warm, human sentences tailored to what the user shared"
}}"""


def is_groq_configured() -> bool:
    return bool((settings.GROQ_API_KEY or "").strip())


def _safe_default_refs(pathway: str) -> list:
    refs = [
        {
            "type": "phone",
            "name": "Emergency Response Support System",
            "description": "24x7 emergency help for immediate danger across India.",
            "url": "https://112.gov.in/",
            "phone": "112",
        },
        {
            "type": "phone",
            "name": "NALSA Free Legal Aid Helpline",
            "description": "Official free legal aid information for eligible workers, women, and children.",
            "url": "https://nalsa.gov.in/",
            "phone": "15100",
        },
    ]
    if pathway == "woman":
        refs.insert(1, {
            "type": "phone",
            "name": "Women Helpline (All India)",
            "description": "Official helpline for women facing harassment, violence, or distress.",
            "url": "https://wcd.nic.in/",
            "phone": "181",
        })
    elif pathway == "child":
        refs.insert(1, {
            "type": "phone",
            "name": "Child Helpline (Childline)",
            "description": "24x7 assistance for children in distress or exploitation.",
            "url": "https://www.childlineindia.org/",
            "phone": "1098",
        })
    else:
        refs.append({
            "type": "website",
            "name": "Ministry of Labour & Employment",
            "description": "Official labour portal and grievance guidance.",
            "url": "https://labour.gov.in/",
            "phone": None,
        })
    return refs


def _fallback_response(
    user_text: str,
    category_hint: Optional[str],
    pathway: str = "unsure",
    reason: str = "unavailable",
) -> SaathiAIResponse:
    urgent_kw = any(
        w in (user_text or "").lower()
        for w in ("hit", "beat", "kill", "threat", "danger", "assault", "violence", "rape", "abuse", "bachao", "dhamki", "maar")
    )
    return SaathiAIResponse(
        reply=(
            "I received your message. Our automated AI analysis is temporarily unavailable right now, "
            "so I cannot generate a custom answer — please prioritize your safety and use the verified official contacts below."
        ),
        summary=(
            "We received what you shared. You do not have to handle everything at once. "
            "Start with your safety and keep your important records safe."
        ),
        category=category_hint or "Other",
        urgency="emergency" if urgent_kw else "normal",
        possible_concerns=[f"Automated analysis unavailable ({reason})."],
        immediate_safety=(
            "If you feel unsafe or face immediate danger, move to a safer place and call Emergency 112"
            + (" or Women Helpline 181." if pathway == "woman" else " or Child Helpline 1098." if pathway == "child" else ".")
        ),
        rights_explanation=(
            "Official Indian legal information is available through India Code (indiacode.nic.in) "
            "and free legal aid eligibility guidance is available via NALSA (15100 / nalsa.gov.in)."
        ),
        support_checklist=[
            "Make sure you are somewhere you feel safe.",
            "Keep relevant messages, receipts, attendance records, or photos saved safely.",
            "Write down dates, times, names, and any amounts involved.",
            "Contact verified official support if the situation continues or worsens.",
        ],
        evidence_to_preserve=["Messages or screenshots", "Payment or work records", "Dates, times, and witness details"],
        follow_up_questions=[
            "Are you in a safe place right now?",
            "When did this happen, and which city/state are you in?",
        ],
        help_type="Emergency safety" if urgent_kw else "General worker support",
        safety_note=(
            "If you are in immediate danger, call 112 right away. "
            "Astitva provides general support guidance, not legal representation."
        ),
        next_choices=["Draft a complaint for me", "Find verified help near me", "Retry AI analysis"],
        official_references=_safe_default_refs(pathway),
        support_mood="fear" if urgent_kw else "general",
        support_message="You don't have to face this alone. Take one small step at a time.",
    )


def _normalize_ai_response(data: dict, pathway: str, fallback_cat: Optional[str]) -> SaathiAIResponse:
    refs = filter_verified_references(data.get("official_references", []))
    if not refs:
        refs = _safe_default_refs(pathway)
    data["official_references"] = refs
    if not data.get("category"):
        data["category"] = fallback_cat or "Other"
    if not data.get("reply"):
        data["reply"] = data.get("summary") or "I hear you. Let's take this one step at a time."
    if data.get("urgency") not in ("normal", "urgent", "emergency"):
        data["urgency"] = "normal"
    # Normalize draft if accidentally returned
    data["complaint_draft"] = None
    return SaathiAIResponse(**data)


def analyze_situation(
    text: str,
    category_hint: Optional[str] = None,
    pathway: str = "unsure",
    history: Optional[List[dict]] = None,
    response_language: str = "en",
) -> SaathiAIResponse:
    """Send single-turn or multi-turn conversation through Groq with verified grounding."""
    key = (settings.GROQ_API_KEY or "").strip()
    if not key:
        logger.warning("Saathi Groq request skipped: GROQ_API_KEY missing.")
        return _fallback_response(text, category_hint, pathway=pathway, reason="GROQ_API_KEY not configured")

    try:
        from groq import Groq

        client = Groq(api_key=key, timeout=25.0)
        messages = [{"role": "system", "content": _build_system_prompt(pathway, category_hint, response_language)}]

        for turn in (history or [])[-10:]:
            role = turn.get("role")
            content = (turn.get("english_content") or turn.get("content") or "").strip()
            if role in ("user", "assistant") and content:
                messages.append({"role": role, "content": content[:2000]})

        user_content = text.strip()
        if category_hint:
            user_content += f"\n\nUser-selected category: {category_hint}"
        messages.append({"role": "user", "content": user_content})

        completion = client.chat.completions.create(
            model=settings.GROQ_MODEL,
            messages=messages,
            temperature=0.25,
            max_tokens=1600,
            response_format={"type": "json_object"},
        )
        if not completion.choices or not completion.choices[0].message.content:
            raise ValueError("Groq returned empty completion.")

        data = json.loads(completion.choices[0].message.content)
        return _normalize_ai_response(data, pathway=pathway, fallback_cat=category_hint)
    except Exception as exc:
        logger.exception("Saathi Groq request failed: %s", exc)
        return _fallback_response(text, category_hint, pathway=pathway, reason=type(exc).__name__)


def generate_complaint_draft(
    conversation_text: str,
    pathway: str = "unsure",
    category_hint: Optional[str] = None,
    target_language: str = "en",
) -> Optional[SaathiComplaintDraft]:
    """Generate a factual, editable complaint/application draft without fabricating missing facts."""
    key = (settings.GROQ_API_KEY or "").strip()
    if not key:
        return SaathiComplaintDraft(
            title=f"{category_hint or 'Workplace'} Complaint Draft",
            category=category_hint or "Other",
            pathway=pathway,
            to_authority="District Labour Office / Appropriate Authority",
            subject=f"Request for assistance regarding {category_hint or 'workplace issue'}",
            body=(
                "To the Concerned Authority,\n\n"
                "I am writing to submit details of my concern:\n\n"
                f"{conversation_text.strip()}\n\n"
                "Please guide me on the appropriate next steps and assistance.\n\n"
                "Sincerely,\n[Your Name]\n[Your Phone Number]\n[City / State]\n[Date]"
            ),
            evidence_mentioned=[],
        )

    lang_note = (
        "Write title, subject, and body in simple Hinglish (Roman Hindi)."
        if target_language == "hi-Latn"
        else "Write title, subject, and body in clear, formal yet simple English."
    )
    prompt = f"""Draft a factual, editable complaint/application letter based ONLY on the facts stated below.
CRITICAL:
- NEVER invent names, addresses, dates, phone numbers, legal sections, or monetary amounts.
- Use placeholders like [Your Name], [City], [Date], [Employer/Contractor Name] for missing details.
- Clearly keep every stated name, phone, date, and amount EXACT.
- Do not cite unverified legal section numbers.
- {lang_note}

Return ONLY valid JSON:
{{
  "title": "Short case title (max 80 chars)",
  "category": "One of: {', '.join(ALLOWED_CATEGORIES)}",
  "pathway": "{pathway}",
  "to_authority": "Appropriate generic authority (e.g. District Labour Office / Internal Committee / District Legal Services Authority / Local Police Station)",
  "subject": "Clear subject line",
  "body": "Well-structured editable application letter with placeholders for missing info",
  "location_text": "city/state if mentioned else null",
  "incident_date": "date/period if mentioned else null",
  "respondent_name": "name if mentioned else null",
  "amount_disputed": "amount if mentioned else null",
  "evidence_mentioned": ["evidence mentioned by user"]
}}"""

    try:
        from groq import Groq

        client = Groq(api_key=key, timeout=25.0)
        completion = client.chat.completions.create(
            model=settings.GROQ_MODEL,
            messages=[
                {"role": "system", "content": prompt},
                {"role": "user", "content": conversation_text[:4000]},
            ],
            temperature=0.2,
            max_tokens=1400,
            response_format={"type": "json_object"},
        )
        raw = completion.choices[0].message.content
        if not raw:
            return None
        data = json.loads(raw)
        return SaathiComplaintDraft(**data)
    except Exception as exc:
        logger.exception("Complaint draft generation failed: %s", exc)
        return None
