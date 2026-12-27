"""
Astitva Saathi Router — AI Rights & Protection Assistant with live two-way translation.

Supports:
- POST /api/saathi/analyze        (backward-compatible structured analysis)
- POST /api/saathi/chat           (multi-turn contextual conversation + two-way translation)
- POST /api/saathi/draft          (editable complaint/application draft generation)
- POST /api/saathi/translate-plan (re-translate existing response on language switch / retry)
- GET  /api/saathi/history        (user's saved conversations)
- GET  /api/saathi/{saathi_id}    (saved conversation detail, ownership checked)
- DELETE /api/saathi/{saathi_id}  (delete saved conversation, ownership checked)
"""
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.profile import Profile
from app.models.saathi import SaathiRequest
from app.models.user import User
from app.schemas.saathi import (
    SaathiAnalyzeRequest,
    SaathiAnalyzeResponse,
    SaathiChatRequest,
    SaathiComplaintDraft,
    SaathiDetail,
    SaathiDraftRequest,
    SaathiHistoryItem,
    SaathiTranslatePlanRequest,
    TranslationMeta,
)
from app.services.groq_service import analyze_situation, generate_complaint_draft
from app.services.translate_service import (
    detect_language,
    normalize_language_code,
    translate_saathi_payload,
    translate_text,
)
from app.utils.deps import get_current_user, get_optional_user
from app.data.saathi_help import get_saathi_help

router = APIRouter(prefix="/api/saathi", tags=["saathi"])


def _normalize_help_resources(city: Optional[str], category: Optional[str]) -> tuple:
    """Fix legacy help_data.get('resources') bug by flattening verified saathi_help output."""
    try:
        help_data = get_saathi_help(city=city or "", category=category or "")
        if not isinstance(help_data, dict):
            return city or "", []
    except Exception:
        return city or "", []

    flat = []
    seen = set()
    order = help_data.get("priority") or ["emergency", "police", "labour", "legal"]
    for bucket in list(order) + ["emergency", "police", "labour", "legal", "child", "other"]:
        items = help_data.get(bucket) or []
        if not isinstance(items, list):
            continue
        for item in items:
            if not isinstance(item, dict):
                continue
            name = item.get("name") or ""
            val = item.get("value") or ""
            key = (name, val)
            if key in seen or not name:
                continue
            seen.add(key)
            item_type = item.get("type") or "website"
            flat.append({
                "type": item_type,
                "name": name,
                "description": item.get("description") or "",
                "url": val if item_type == "website" else "",
                "phone": val if item_type == "phone" else None,
            })
    return help_data.get("city") or city or "", flat


def _run_saathi_turn(
    *,
    original_text: str,
    pathway: str,
    category: Optional[str],
    target_language_input: Optional[str],
    history_dicts: List[dict],
    original_transcript: Optional[str],
    conversation_id: Optional[str],
    save: bool,
    current_user: Optional[User],
    db: Session,
) -> SaathiAnalyzeResponse:
    # 1. Detect incoming language (Hindi / Hinglish / English)
    detected_lang = detect_language(original_text)
    target_lang = normalize_language_code(target_language_input) if target_language_input else (
        detected_lang if detected_lang in ("hi", "hi-Latn", "en") else "en"
    )

    # 2. Translate incoming message to English for consistent AI processing (preserving entities)
    english_text = original_text
    incoming_translated = False
    trans_fallback = False
    trans_failed = False
    trans_error = None
    preserved_entities: List[str] = []

    if detected_lang not in ("en", "unknown"):
        t_in = translate_text(original_text, target_language="en", source_language=detected_lang)
        english_text = t_in["translated_text"]
        incoming_translated = not t_in["fallback"]
        trans_fallback = t_in["fallback"]
        trans_failed = t_in["failed"]
        trans_error = t_in["error"]
        preserved_entities.extend(t_in.get("preserved_entities", []))

    # 3. Call Groq AI (if target_lang is hi-Latn, ask LLM directly for natural Hinglish!)
    ai_lang_for_llm = "hi-Latn" if target_lang == "hi-Latn" else "en"
    ai_response = analyze_situation(
        english_text,
        category_hint=category,
        pathway=pathway,
        history=history_dicts,
        response_language=ai_lang_for_llm,
    )

    # 4. Translate outgoing response back into target_lang when needed (hi)
    outgoing_translated = False
    if target_lang == "hi":
        t_dict, t_meta = translate_saathi_payload(
            ai_response.model_dump(), target_language="hi", source_language="en"
        )
        ai_response = type(ai_response)(**t_dict)
        outgoing_translated = t_meta["translated"]
        if t_meta["fallback"]:
            trans_fallback = True
            trans_failed = True
            trans_error = t_meta["error"] or trans_error
    elif target_lang == "hi-Latn":
        outgoing_translated = True

    # 5. Profile city & normalized verified help resources
    city = None
    if current_user:
        profile = db.query(Profile).filter(Profile.user_id == current_user.id).first()
        if profile:
            city = profile.current_city
    help_city, help_resources = _normalize_help_resources(city=city, category=ai_response.category or category)

    # Merge AI's verified references without duplicates
    seen_refs = {(r["name"], r.get("url", ""), r.get("phone") or "") for r in help_resources}
    for ref in ai_response.official_references:
        ref_d = ref.model_dump()
        rk = (ref_d["name"], ref_d.get("url", ""), ref_d.get("phone") or "")
        if rk not in seen_refs:
            seen_refs.add(rk)
            help_resources.append(ref_d)

    # 6. Persist conversation safely for authenticated users
    saved = False
    request_id = None
    updated_history = list(history_dicts) + [
        {"role": "user", "content": original_text, "language": detected_lang, "english_content": english_text},
        {"role": "assistant", "content": ai_response.reply or ai_response.summary, "language": target_lang},
    ]

    if save and current_user:
        record = None
        if conversation_id:
            record = (
                db.query(SaathiRequest)
                .filter(SaathiRequest.id == conversation_id, SaathiRequest.user_id == current_user.id)
                .first()
            )
        if record:
            record.pathway = pathway
            record.target_language = target_lang
            record.category_input = category or ai_response.category
            record.ai_response = ai_response.model_dump()
            record.conversation_history = updated_history
        else:
            record = SaathiRequest(
                user_id=current_user.id,
                original_text=original_text,
                original_language=detected_lang,
                english_text=english_text,
                category_input=category or ai_response.category,
                pathway=pathway,
                target_language=target_lang,
                ai_response=ai_response.model_dump(),
                conversation_history=updated_history,
            )
            db.add(record)
        db.commit()
        db.refresh(record)
        saved = True
        request_id = record.id

    return SaathiAnalyzeResponse(
        id=request_id,
        pathway=pathway,
        original_text=original_text,
        original_transcript=original_transcript,
        original_language=detected_lang,
        target_language=target_lang,
        english_text=english_text,
        ai_response=ai_response,
        translation=TranslationMeta(
            detected_source_language=detected_lang,
            target_language=target_lang,
            incoming_translated=incoming_translated,
            outgoing_translated=outgoing_translated,
            fallback=trans_fallback,
            failed=trans_failed,
            error=trans_error,
            preserved_entities=preserved_entities,
        ),
        saved=saved,
        city=help_city,
        help_resources=help_resources,
    )


@router.post("/analyze", response_model=SaathiAnalyzeResponse)
def analyze(
    payload: SaathiAnalyzeRequest,
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    original_text = payload.text.strip()
    if not original_text:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Please describe what happened.")
    return _run_saathi_turn(
        original_text=original_text,
        pathway=payload.pathway,
        category=payload.category,
        target_language_input=payload.target_language,
        history_dicts=[],
        original_transcript=payload.original_transcript,
        conversation_id=None,
        save=payload.save,
        current_user=current_user,
        db=db,
    )


@router.post("/chat", response_model=SaathiAnalyzeResponse)
def chat(
    payload: SaathiChatRequest,
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    message = payload.message.strip()
    if not message:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Please enter a message.")
    history_dicts = [t.model_dump() for t in payload.history]
    return _run_saathi_turn(
        original_text=message,
        pathway=payload.pathway,
        category=payload.category,
        target_language_input=payload.target_language,
        history_dicts=history_dicts,
        original_transcript=payload.original_transcript,
        conversation_id=payload.conversation_id,
        save=payload.save,
        current_user=current_user,
        db=db,
    )


@router.post("/draft", response_model=SaathiComplaintDraft)
def create_draft(
    payload: SaathiDraftRequest,
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    parts = []
    if payload.summary_context:
        parts.append(payload.summary_context.strip())
    for t in payload.history[-12:]:
        if t.role == "user":
            parts.append((t.english_content or t.content).strip())
    context = "\n".join(parts).strip()
    if len(context) < 5:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please share details of what happened before generating a draft.",
        )

    target_lang = normalize_language_code(payload.target_language)
    draft = generate_complaint_draft(
        context,
        pathway=payload.pathway,
        category_hint=payload.category,
        target_language=target_lang,
    )
    if not draft:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="Could not generate draft right now.")

    # Translate draft to Hindi if requested
    if target_lang == "hi":
        draft.title = translate_text(draft.title, target_language="hi", source_language="en")["translated_text"]
        draft.subject = translate_text(draft.subject, target_language="hi", source_language="en")["translated_text"]
        draft.body = translate_text(draft.body, target_language="hi", source_language="en")["translated_text"]

    # Save draft on conversation record if authenticated and linked
    if current_user and payload.conversation_id:
        record = (
            db.query(SaathiRequest)
            .filter(SaathiRequest.id == payload.conversation_id, SaathiRequest.user_id == current_user.id)
            .first()
        )
        if record:
            record.complaint_draft = draft.model_dump()
            db.commit()

    return draft


@router.post("/translate-plan")
def translate_plan(payload: SaathiTranslatePlanRequest):
    translated, meta = translate_saathi_payload(
        payload.ai_response,
        target_language=payload.target_language,
        source_language=payload.source_language,
    )
    return {"ai_response": translated, "translation": meta}


@router.get("/history", response_model=List[SaathiHistoryItem])
def history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    records = (
        db.query(SaathiRequest)
        .filter(SaathiRequest.user_id == current_user.id)
        .order_by(SaathiRequest.created_at.desc())
        .all()
    )
    items = []
    for r in records:
        summary = None
        category = r.category_input
        if isinstance(r.ai_response, dict):
            summary = r.ai_response.get("summary")
            category = r.ai_response.get("category") or category
        items.append(
            SaathiHistoryItem(
                id=r.id,
                pathway=getattr(r, "pathway", "unsure") or "unsure",
                category=category,
                summary=summary,
                target_language=getattr(r, "target_language", "en") or "en",
                has_draft=bool(getattr(r, "complaint_draft", None)),
                created_at=r.created_at,
            )
        )
    return items


@router.get("/{saathi_id}", response_model=SaathiDetail)
def get_saathi_detail(
    saathi_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    record = (
        db.query(SaathiRequest)
        .filter(SaathiRequest.id == saathi_id, SaathiRequest.user_id == current_user.id)
        .first()
    )
    if not record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Saathi record not found.")
    return record


@router.delete("/{saathi_id}", status_code=status.HTTP_200_OK)
def delete_saathi_detail(
    saathi_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    record = (
        db.query(SaathiRequest)
        .filter(SaathiRequest.id == saathi_id, SaathiRequest.user_id == current_user.id)
        .first()
    )
    if not record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Saathi record not found.")
    db.delete(record)
    db.commit()
    return {"status": "ok"}
