"""
My Cases Router — Authenticated Complaint Management & Evidence Vault.

STRICT SECURITY:
- Every endpoint requires JWT authentication.
- Users can ONLY access, edit, upload to, or download their own cases.
- Supporting evidence is stored outside /static and served via authenticated download.
- Duplicate submissions prevented via idempotency_key and short-window content hash check.
- Internal Astitva tracking is explicitly distinguished from official government submission.
"""
from datetime import datetime, timedelta
from typing import List, Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from fastapi.responses import FileResponse, Response
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.case import Case, CaseEvidence, CaseUpdate
from app.models.user import User
from app.schemas.case import (
    CaseCreate,
    CaseDetailOut,
    CaseListItem,
    CaseNoteCreate,
    CaseUpdateFields,
    CaseUpdateOut,
    EvidenceOut,
)
from app.services.case_pdf_service import generate_case_pdf
from app.services.case_service import compute_content_hash, generate_case_code
from app.services.evidence_storage import (
    MAX_EVIDENCE_PER_CASE,
    resolve_private_evidence_path,
    save_private_evidence,
)
from app.utils.deps import get_current_user

router = APIRouter(prefix="/api/cases", tags=["cases"])


def _get_owned_case(db: Session, case_id: str, user: User) -> Case:
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Case not found.")
    if case.user_id != user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You do not have access to this case.")
    return case


def _to_detail(case: Case, user: Optional[User] = None, include_internal: bool = False) -> CaseDetailOut:
    updates = [u for u in case.updates if include_internal or not u.is_internal]
    return CaseDetailOut(
        id=case.id,
        case_code=case.case_code,
        user_id=case.user_id,
        user_name=user.full_name if user else None,
        user_email=user.email if user else None,
        saathi_request_id=case.saathi_request_id,
        pathway=case.pathway,
        category=case.category,
        title=case.title,
        description=case.description,
        draft_text=case.draft_text,
        original_transcript=case.original_transcript,
        original_language=case.original_language,
        incident_date=case.incident_date,
        location_text=case.location_text,
        respondent_name=case.respondent_name,
        amount_disputed=case.amount_disputed,
        status=case.status,
        priority=case.priority,
        created_at=case.created_at,
        submitted_at=case.submitted_at,
        updated_at=case.updated_at,
        evidence=[EvidenceOut.model_validate(e) for e in case.evidence],
        updates=[CaseUpdateOut.model_validate(u) for u in updates],
    )


@router.post("", response_model=CaseDetailOut, status_code=status.HTTP_201_CREATED)
def create_case(
    payload: CaseCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    # 1. Idempotency key deduplication
    if payload.idempotency_key:
        existing = (
            db.query(Case)
            .filter(Case.idempotency_key == payload.idempotency_key)
            .first()
        )
        if existing:
            if existing.user_id != current_user.id:
                raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Duplicate request key.")
            return _to_detail(existing, current_user)

    # 2. Duplicate complaint check (identical content by same user in last 15 minutes)
    c_hash = compute_content_hash(current_user.id, payload.category, payload.title, payload.description)
    recent_cutoff = datetime.utcnow() - timedelta(minutes=15)
    dup = (
        db.query(Case)
        .filter(
            Case.user_id == current_user.id,
            Case.content_hash == c_hash,
            Case.created_at >= recent_cutoff,
        )
        .first()
    )
    if dup:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"A very similar case ({dup.case_code}) was just created. Please open it from My Cases.",
        )

    case_code = generate_case_code(db)
    now = datetime.utcnow()
    initial_status = "submitted" if payload.submit_immediately else "draft"

    case = Case(
        case_code=case_code,
        user_id=current_user.id,
        saathi_request_id=payload.saathi_request_id,
        idempotency_key=payload.idempotency_key,
        content_hash=c_hash,
        pathway=payload.pathway or "unsure",
        category=payload.category.strip(),
        title=payload.title.strip(),
        description=payload.description.strip(),
        draft_text=(payload.draft_text or "").strip() or None,
        original_transcript=payload.original_transcript,
        original_language=payload.original_language or "en",
        incident_date=payload.incident_date,
        location_text=payload.location_text,
        respondent_name=payload.respondent_name,
        amount_disputed=payload.amount_disputed,
        status=initial_status,
        priority=payload.priority,
        created_at=now,
        submitted_at=now if payload.submit_immediately else None,
        updated_at=now,
    )
    db.add(case)
    db.flush()

    db.add(
        CaseUpdate(
            case_id=case.id,
            author_id=current_user.id,
            author_role="user",
            update_type="created",
            old_status=None,
            new_status=initial_status,
            message=(
                "Case submitted for internal Astitva tracking (not filed with any government portal)."
                if payload.submit_immediately
                else "Draft case created in My Cases. Review and submit when ready."
            ),
            is_internal=False,
        )
    )
    db.commit()
    db.refresh(case)
    return _to_detail(case, current_user)


@router.get("", response_model=List[CaseListItem])
def list_my_cases(
    status_filter: Optional[str] = Query(None, alias="status"),
    category: Optional[str] = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(Case).filter(Case.user_id == current_user.id)
    if status_filter:
        q = q.filter(Case.status == status_filter)
    if category:
        q = q.filter(Case.category == category)
    rows = q.order_by(Case.updated_at.desc()).all()
    items = []
    for c in rows:
        items.append(
            CaseListItem(
                id=c.id,
                case_code=c.case_code,
                pathway=c.pathway,
                category=c.category,
                title=c.title,
                status=c.status,
                priority=c.priority,
                location_text=c.location_text,
                evidence_count=len(c.evidence),
                created_at=c.created_at,
                submitted_at=c.submitted_at,
                updated_at=c.updated_at,
            )
        )
    return items


@router.get("/{case_id}", response_model=CaseDetailOut)
def get_case(
    case_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    case = _get_owned_case(db, case_id, current_user)
    return _to_detail(case, current_user, include_internal=False)


@router.put("/{case_id}", response_model=CaseDetailOut)
def update_case(
    case_id: str,
    payload: CaseUpdateFields,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    case = _get_owned_case(db, case_id, current_user)
    if case.status == "resolved":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Resolved cases cannot be edited directly. You may add an update note instead.",
        )

    changes = payload.model_dump(exclude_unset=True)
    for k, v in changes.items():
        if v is not None:
            setattr(case, k, v.strip() if isinstance(v, str) else v)

    case.content_hash = compute_content_hash(case.user_id, case.category, case.title, case.description)
    case.updated_at = datetime.utcnow()
    db.add(
        CaseUpdate(
            case_id=case.id,
            author_id=current_user.id,
            author_role="user",
            update_type="note",
            message="Case details updated by the user.",
            is_internal=False,
        )
    )
    db.commit()
    db.refresh(case)
    return _to_detail(case, current_user)


@router.post("/{case_id}/submit", response_model=CaseDetailOut)
def submit_case(
    case_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    case = _get_owned_case(db, case_id, current_user)
    if case.status != "draft":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Case is already in '{case.status}' status.",
        )
    if not case.title or len(case.description or "") < 10:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please provide a title and description before submitting.",
        )

    now = datetime.utcnow()
    case.status = "submitted"
    case.submitted_at = now
    case.updated_at = now
    db.add(
        CaseUpdate(
            case_id=case.id,
            author_id=current_user.id,
            author_role="user",
            update_type="status_change",
            old_status="draft",
            new_status="submitted",
            message="Submitted for internal Astitva tracking. This does NOT submit a complaint to any government department.",
            is_internal=False,
        )
    )
    db.commit()
    db.refresh(case)
    return _to_detail(case, current_user)


@router.post("/{case_id}/updates", response_model=CaseUpdateOut, status_code=status.HTTP_201_CREATED)
def add_case_update(
    case_id: str,
    payload: CaseNoteCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    case = _get_owned_case(db, case_id, current_user)
    update = CaseUpdate(
        case_id=case.id,
        author_id=current_user.id,
        author_role="user",
        update_type="additional_info",
        message=payload.message.strip(),
        is_internal=False,
    )
    case.updated_at = datetime.utcnow()
    db.add(update)
    db.commit()
    db.refresh(update)
    return CaseUpdateOut.model_validate(update)


@router.post("/{case_id}/evidence", response_model=EvidenceOut, status_code=status.HTTP_201_CREATED)
async def upload_evidence(
    case_id: str,
    file: UploadFile = File(...),
    caption: Optional[str] = Form(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    case = _get_owned_case(db, case_id, current_user)
    if len(case.evidence) >= MAX_EVIDENCE_PER_CASE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Maximum {MAX_EVIDENCE_PER_CASE} evidence files allowed per case.",
        )

    content = await file.read()
    try:
        meta = save_private_evidence(
            case_id=case.id,
            content=content,
            original_filename=file.filename or "evidence",
            declared_mime=file.content_type or "",
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))

    ev = CaseEvidence(
        case_id=case.id,
        user_id=current_user.id,
        caption=(caption or "").strip()[:255] or None,
        **meta,
    )
    case.updated_at = datetime.utcnow()
    db.add(ev)
    db.add(
        CaseUpdate(
            case_id=case.id,
            author_id=current_user.id,
            author_role="user",
            update_type="evidence_added",
            message=f"Uploaded supporting evidence: {meta['original_filename']} (SHA-256: {meta['sha256_hash'][:12]}…)",
            is_internal=False,
        )
    )
    db.commit()
    db.refresh(ev)
    return EvidenceOut.model_validate(ev)


@router.get("/{case_id}/evidence/{evidence_id}")
def download_evidence(
    case_id: str,
    evidence_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Case not found.")
    is_admin = (getattr(current_user, "role", "user") or "user").lower() == "admin"
    if case.user_id != current_user.id and not is_admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied to private evidence.")

    ev = (
        db.query(CaseEvidence)
        .filter(CaseEvidence.id == evidence_id, CaseEvidence.case_id == case.id)
        .first()
    )
    if not ev:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Evidence file not found.")

    try:
        abs_path = resolve_private_evidence_path(ev.stored_path)
    except (ValueError, FileNotFoundError):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Evidence file unavailable.")

    return FileResponse(
        path=abs_path,
        media_type=ev.mime_type,
        filename=ev.original_filename,
        headers={"X-Content-Type-Options": "nosniff", "Cache-Control": "no-store"},
    )


@router.get("/{case_id}/pdf")
def download_case_pdf(
    case_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Case not found.")
    is_admin = (getattr(current_user, "role", "user") or "user").lower() == "admin"
    if case.user_id != current_user.id and not is_admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    owner = db.query(User).filter(User.id == case.user_id).first()
    pdf_bytes = generate_case_pdf(
        case_obj=case,
        owner_name=owner.full_name if owner else "Astitva Member",
        evidence_list=case.evidence,
        updates_list=case.updates,
    )
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="{case.case_code}.pdf"',
            "Cache-Control": "no-store",
        },
    )
