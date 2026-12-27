"""
Admin Dashboard Router — Strictly guarded by require_admin (backend RBAC).

Every mutating action writes an immutable AuditLog entry.
"""
from datetime import datetime
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.case import Case, CaseUpdate
from app.models.support_resource import AuditLog, SupportResource
from app.models.user import User
from app.schemas.case import (
    AdminRemarkCreate,
    AdminStatusChange,
    CaseDetailOut,
    CaseListItem,
    CaseUpdateOut,
    EvidenceOut,
)
from app.schemas.support_resource import (
    AuditLogOut,
    SupportResourceCreate,
    SupportResourceOut,
    SupportResourceUpdate,
    is_permitted_official_source_url,
)
from app.services.case_service import is_admin_transition_allowed, log_audit
from app.utils.deps import require_admin

router = APIRouter(prefix="/api/admin", tags=["admin"])


def _validate_verified_resource(resource: SupportResource) -> None:
    has_latitude = resource.latitude is not None
    has_longitude = resource.longitude is not None
    if has_latitude != has_longitude:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Latitude and longitude must be supplied together.",
        )
    if has_latitude and not resource.coordinate_source:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Coordinates require a coordinate source.",
        )
    if resource.is_verified or resource.verification_status == "verified":
        if not resource.is_verified or resource.verification_status != "verified":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Verified resources must use both verified status fields.",
            )
        if not resource.source_name or not resource.verification_note or not resource.last_verified_date:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Verified resources require the official source name, verification note, and last-checked date.",
            )
        if not resource.official_source_url.startswith("https://"):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Verified resources must use an HTTPS official source URL.",
            )
        if not is_permitted_official_source_url(resource.official_source_url):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Verified resources must use an allowed official government or legal-services source.",
            )
        if resource.last_verified_date > datetime.utcnow().date():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="The last-checked date cannot be in the future.",
            )


@router.get("/stats")
def admin_stats(
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    status_rows = db.query(Case.status, func.count(Case.id)).group_by(Case.status).all()
    cat_rows = db.query(Case.category, func.count(Case.id)).group_by(Case.category).all()
    pathway_rows = db.query(Case.pathway, func.count(Case.id)).group_by(Case.pathway).all()

    total_cases = db.query(func.count(Case.id)).scalar() or 0
    total_users = db.query(func.count(User.id)).scalar() or 0
    total_resources = db.query(func.count(SupportResource.id)).filter(SupportResource.is_active == True).scalar() or 0
    verified_resources = (
        db.query(func.count(SupportResource.id))
        .filter(SupportResource.is_active == True, SupportResource.is_verified == True)
        .scalar()
        or 0
    )

    return {
        "total_cases": total_cases,
        "total_users": total_users,
        "by_status": {s: c for s, c in status_rows},
        "by_category": sorted([{"category": k, "count": v} for k, v in cat_rows], key=lambda x: -x["count"]),
        "by_pathway": {p: c for p, c in pathway_rows},
        "total_resources": total_resources,
        "verified_resources": verified_resources,
    }


@router.get("/cases", response_model=List[CaseListItem])
def admin_list_cases(
    status_filter: Optional[str] = Query(None, alias="status"),
    category: Optional[str] = Query(None),
    priority: Optional[str] = Query(None),
    q: Optional[str] = Query(None, max_length=120),
    include_drafts: bool = Query(False),
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    query = db.query(Case)
    if status_filter:
        query = query.filter(Case.status == status_filter)
    elif not include_drafts:
        query = query.filter(Case.status != "draft")
    if category:
        query = query.filter(Case.category == category)
    if priority:
        query = query.filter(Case.priority == priority)
    if q and q.strip():
        like = f"%{q.strip()}%"
        query = query.filter(or_(Case.case_code.ilike(like), Case.title.ilike(like), Case.location_text.ilike(like)))

    rows = query.order_by(Case.updated_at.desc()).limit(200).all()
    return [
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
        for c in rows
    ]


@router.get("/cases/{case_id}", response_model=CaseDetailOut)
def admin_get_case(
    case_id: str,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Case not found.")
    owner = db.query(User).filter(User.id == case.user_id).first()
    return CaseDetailOut(
        id=case.id,
        case_code=case.case_code,
        user_id=case.user_id,
        user_name=owner.full_name if owner else None,
        user_email=owner.email if owner else None,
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
        updates=[CaseUpdateOut.model_validate(u) for u in case.updates],
    )


@router.patch("/cases/{case_id}/status", response_model=CaseDetailOut)
def admin_update_case_status(
    case_id: str,
    payload: AdminStatusChange,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Case not found.")
    if not is_admin_transition_allowed(case.status, payload.status):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot transition case from '{case.status}' to '{payload.status}'.",
        )

    old_status = case.status
    case.status = payload.status
    case.updated_at = datetime.utcnow()
    if payload.status == "submitted" and not case.submitted_at:
        case.submitted_at = datetime.utcnow()

    remark_text = (payload.remark or f"Status updated from {old_status.replace('_', ' ')} to {payload.status.replace('_', ' ')}.").strip()
    db.add(
        CaseUpdate(
            case_id=case.id,
            author_id=admin.id,
            author_role="admin",
            update_type="status_change",
            old_status=old_status,
            new_status=payload.status,
            message=remark_text,
            is_internal=False,
        )
    )
    log_audit(
        db,
        actor=admin,
        action="case_status_changed",
        target_type="case",
        target_id=case.case_code,
        details={"old_status": old_status, "new_status": payload.status, "remark": remark_text},
    )
    db.commit()
    db.refresh(case)
    owner = db.query(User).filter(User.id == case.user_id).first()
    return admin_get_case(case.id, _admin=admin, db=db) if not owner else CaseDetailOut(
        id=case.id,
        case_code=case.case_code,
        user_id=case.user_id,
        user_name=owner.full_name,
        user_email=owner.email,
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
        updates=[CaseUpdateOut.model_validate(u) for u in case.updates],
    )


@router.post("/cases/{case_id}/remarks", response_model=CaseUpdateOut, status_code=status.HTTP_201_CREATED)
def admin_add_remark(
    case_id: str,
    payload: AdminRemarkCreate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Case not found.")

    upd = CaseUpdate(
        case_id=case.id,
        author_id=admin.id,
        author_role="admin",
        update_type="admin_remark",
        message=payload.message.strip(),
        is_internal=payload.is_internal,
    )
    case.updated_at = datetime.utcnow()
    db.add(upd)
    log_audit(
        db,
        actor=admin,
        action="case_remark_added",
        target_type="case",
        target_id=case.case_code,
        details={"is_internal": payload.is_internal},
    )
    db.commit()
    db.refresh(upd)
    return CaseUpdateOut.model_validate(upd)


@router.get("/resources", response_model=List[SupportResourceOut])
def admin_list_resources(
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    rows = db.query(SupportResource).order_by(SupportResource.updated_at.desc()).all()
    return [SupportResourceOut.model_validate(r) for r in rows]


@router.post("/resources", response_model=SupportResourceOut, status_code=status.HTTP_201_CREATED)
def admin_create_resource(
    payload: SupportResourceCreate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    if not payload.official_source_url.startswith(("http://", "https://")):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Official source URL must start with http:// or https://")
    res = SupportResource(**payload.model_dump(), created_by=admin.id)
    _validate_verified_resource(res)
    db.add(res)
    db.flush()
    log_audit(
        db,
        actor=admin,
        action="resource_created",
        target_type="support_resource",
        target_id=res.id,
        details={"name": res.name, "is_verified": res.is_verified},
    )
    db.commit()
    db.refresh(res)
    return SupportResourceOut.model_validate(res)


@router.put("/resources/{resource_id}", response_model=SupportResourceOut)
def admin_update_resource(
    resource_id: str,
    payload: SupportResourceUpdate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    res = db.query(SupportResource).filter(SupportResource.id == resource_id).first()
    if not res:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Support resource not found.")
    data = payload.model_dump(exclude_unset=True)
    if "official_source_url" in data and data["official_source_url"] and not data["official_source_url"].startswith(("http://", "https://")):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Official source URL must start with http:// or https://")
    for k, v in data.items():
        setattr(res, k, v)
    res.updated_at = datetime.utcnow()
    _validate_verified_resource(res)
    log_audit(
        db,
        actor=admin,
        action="resource_updated",
        target_type="support_resource",
        target_id=res.id,
        details={"updated_fields": list(data.keys()), "is_verified": res.is_verified},
    )
    db.commit()
    db.refresh(res)
    return SupportResourceOut.model_validate(res)


@router.delete("/resources/{resource_id}", status_code=status.HTTP_200_OK)
def admin_delete_resource(
    resource_id: str,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    res = db.query(SupportResource).filter(SupportResource.id == resource_id).first()
    if not res:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Support resource not found.")
    name = res.name
    res.is_active = False
    res.updated_at = datetime.utcnow()
    log_audit(
        db,
        actor=admin,
        action="resource_deactivated",
        target_type="support_resource",
        target_id=resource_id,
        details={"name": name, "record_retained": True},
    )
    db.commit()
    return {"status": "deactivated", "record_retained": True}


@router.get("/audit-logs", response_model=List[AuditLogOut])
def admin_audit_logs(
    limit: int = Query(100, ge=1, le=500),
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    rows = db.query(AuditLog).order_by(AuditLog.created_at.desc()).limit(limit).all()
    return [AuditLogOut.model_validate(r) for r in rows]
