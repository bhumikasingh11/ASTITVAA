"""
Private SOS Router — Trusted Emergency Contacts & Internal Alert Log.

STRICT PRIVACY & HONESTY:
- All endpoints require JWT authentication.
- Users can ONLY view/manage their own trusted emergency contacts and alert logs.
- Logging an SOS alert online NEVER claims police / 112 were contacted.
"""
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.support_resource import EmergencyContact, SosAlert
from app.models.user import User
from app.schemas.support_resource import (
    EmergencyContactCreate,
    EmergencyContactOut,
    EmergencyContactUpdate,
    SosAlertCreate,
    SosAlertOut,
)
from app.utils.deps import get_current_user

router = APIRouter(prefix="/api/sos", tags=["sos"])

MAX_CONTACTS = 5


@router.get("/contacts", response_model=List[EmergencyContactOut])
def list_contacts(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(EmergencyContact)
        .filter(EmergencyContact.user_id == current_user.id)
        .order_by(EmergencyContact.is_primary.desc(), EmergencyContact.created_at.asc())
        .all()
    )
    return [EmergencyContactOut.model_validate(r) for r in rows]


@router.post("/contacts", response_model=EmergencyContactOut, status_code=status.HTTP_201_CREATED)
def add_contact(
    payload: EmergencyContactCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    existing_count = db.query(EmergencyContact).filter(EmergencyContact.user_id == current_user.id).count()
    if existing_count >= MAX_CONTACTS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"You can store up to {MAX_CONTACTS} trusted emergency contacts.",
        )
    if payload.is_primary:
        db.query(EmergencyContact).filter(EmergencyContact.user_id == current_user.id).update({"is_primary": False})
    contact = EmergencyContact(
        user_id=current_user.id,
        name=payload.name.strip(),
        phone=payload.phone.strip(),
        relationship=(payload.relationship or "").strip() or None,
        is_primary=payload.is_primary,
    )
    db.add(contact)
    db.commit()
    db.refresh(contact)
    return EmergencyContactOut.model_validate(contact)


@router.put("/contacts/{contact_id}", response_model=EmergencyContactOut)
def update_contact(
    contact_id: str,
    payload: EmergencyContactUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    contact = (
        db.query(EmergencyContact)
        .filter(EmergencyContact.id == contact_id, EmergencyContact.user_id == current_user.id)
        .first()
    )
    if not contact:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Emergency contact not found.")

    if payload.is_primary is True:
        (
            db.query(EmergencyContact)
            .filter(EmergencyContact.user_id == current_user.id, EmergencyContact.id != contact_id)
            .update({"is_primary": False})
        )

    if payload.name is not None:
        contact.name = payload.name.strip()
    if payload.phone is not None:
        contact.phone = payload.phone.strip()
    if payload.relationship is not None:
        contact.relationship = payload.relationship.strip() or None
    if payload.is_primary is not None:
        contact.is_primary = payload.is_primary

    db.commit()
    db.refresh(contact)
    return EmergencyContactOut.model_validate(contact)


@router.delete("/contacts/{contact_id}", status_code=status.HTTP_200_OK)
def delete_contact(
    contact_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    contact = (
        db.query(EmergencyContact)
        .filter(EmergencyContact.id == contact_id, EmergencyContact.user_id == current_user.id)
        .first()
    )
    if not contact:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Emergency contact not found.")
    db.delete(contact)
    db.commit()
    return {"status": "ok"}


@router.post("/alerts", response_model=SosAlertOut, status_code=status.HTTP_201_CREATED)
def create_internal_sos_alert(
    payload: SosAlertCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    alert = SosAlert(
        user_id=current_user.id,
        message=payload.message.strip(),
        latitude=payload.latitude,
        longitude=payload.longitude,
        location_timestamp=payload.location_timestamp,
        channel=payload.channel,
        external_dispatch_status="not_sent_to_authorities",
    )
    db.add(alert)
    db.commit()
    db.refresh(alert)
    return SosAlertOut.model_validate(alert)


@router.get("/alerts", response_model=List[SosAlertOut])
def list_my_sos_alerts(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(SosAlert)
        .filter(SosAlert.user_id == current_user.id)
        .order_by(SosAlert.created_at.desc())
        .limit(30)
        .all()
    )
    return [SosAlertOut.model_validate(r) for r in rows]
