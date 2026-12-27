"""
Find Help — India-Wide Verified Worker Support & Safety Directory Router.

Features:
- All 28 Indian States & 8 Union Territories canonical list + honest coverage matrix
- Problem-based search (Hindi & English shortcuts)
- Location-aware distance calculation & sorting (Haversine, official DB coords only)
- Offline-cacheable emergency pack (verified national helplines & safety steps)
- Supplementary OpenStreetMap Overpass lookup (strictly labeled UNVERIFIED)
"""
from datetime import date
from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.support_resource import SupportResource
from app.schemas.support_resource import SupportResourceOut, is_permitted_official_source_url
from app.data.verified_resources import (
    DIRECTORY_SOURCE_CHECK_DATE,
    DIRECTORY_VERIFIED_RESOURCE_SOURCES,
    VERIFIED_SUPPORT_SEED,
)
from app.data.india_locations import (
    ALL_STATES_AND_UTS,
    INDIA_STATES,
    INDIA_UNION_TERRITORIES,
    PROBLEM_SHORTCUTS,
    SUPPORT_CATEGORIES,
)
from app.services.overpass_service import find_nearby_osm_places, haversine_km

router = APIRouter(prefix="/api/help", tags=["help"])


def seed_verified_resources_if_empty(db: Session) -> int:
    """
    Seed approved sources and demote legacy claims that have not been rechecked.
    Existing records are retained; unsupported details are withheld in place.
    """
    existing_by_name = {r.name: r for r in db.query(SupportResource).all()}
    for row in existing_by_name.values():
        if row.is_verified or row.verification_status == "verified":
            has_latitude = row.latitude is not None
            has_longitude = row.longitude is not None
            coordinates_are_supported = (
                has_latitude == has_longitude
                and (
                    not has_latitude
                    or row.coordinate_source in {"official_published", "verified_address_derived"}
                )
            )
            has_provenance = (
                row.is_verified
                and row.verification_status == "verified"
                and row.last_verified_date is not None
                and bool(row.source_name)
                and bool(row.verification_note)
                and bool(row.official_source_url)
                and row.official_source_url.startswith("https://")
                and is_permitted_official_source_url(row.official_source_url)
                and row.last_verified_date <= DIRECTORY_SOURCE_CHECK_DATE
                and coordinates_are_supported
            )
            if not has_provenance:
                _demote_resource(row)
    added = 0
    for item in VERIFIED_SUPPORT_SEED:
        payload = dict(item)
        trusted = (
            DIRECTORY_VERIFIED_RESOURCE_SOURCES.get(item["name"])
            == item["official_source_url"]
        )
        if trusted:
            payload.update(
                is_verified=True,
                verification_status="verified",
                last_verified_date=DIRECTORY_SOURCE_CHECK_DATE,
            )
        else:
            payload.update(
                is_verified=False,
                verification_status="pending",
                last_verified_date=None,
                contact_phone=None,
                contact_email=None,
                address=None,
                opening_hours=None,
                latitude=None,
                longitude=None,
                coordinate_source=None,
                verification_note="Pending source recheck; unsupported contact and location details are withheld.",
            )

        row = existing_by_name.get(item["name"])
        if row:
            if trusted:
                for field, value in payload.items():
                    if hasattr(row, field):
                        setattr(row, field, value)
            else:
                _demote_resource(row, payload["verification_note"])
                row.official_source_url = payload["official_source_url"]
                row.description = payload["description"]
            continue

        resource = SupportResource(**payload, is_active=True)
        db.add(resource)
        existing_by_name[resource.name] = resource
        added += 1
    db.commit()
    return added


def _demote_resource(row: SupportResource, note: Optional[str] = None) -> None:
    row.is_verified = False
    row.verification_status = "pending"
    row.last_verified_date = None
    row.contact_phone = None
    row.contact_email = None
    row.address = None
    row.opening_hours = None
    row.latitude = None
    row.longitude = None
    row.coordinate_source = None
    row.verification_note = note or "Pending source recheck; unsupported contact and location details are withheld."


def _verified_resource_query(query):
    return query.filter(
        SupportResource.is_verified.is_(True),
        SupportResource.verification_status == "verified",
        SupportResource.last_verified_date.is_not(None),
    )


def _is_currently_verified(resource: SupportResource) -> bool:
    has_latitude = resource.latitude is not None
    has_longitude = resource.longitude is not None
    coordinates_are_supported = (
        has_latitude == has_longitude
        and (
            not has_latitude
            or resource.coordinate_source in {"official_published", "verified_address_derived"}
        )
    )
    return bool(
        resource.is_verified
        and resource.verification_status == "verified"
        and resource.last_verified_date
        and resource.last_verified_date <= date.today()
        and resource.source_name
        and resource.verification_note
        and resource.official_source_url
        and resource.official_source_url.startswith("https://")
        and is_permitted_official_source_url(resource.official_source_url)
        and coordinates_are_supported
    )


@router.get("/meta")
def help_meta(db: Session = Depends(get_db)):
    rows = db.query(SupportResource).filter(SupportResource.is_active == True).all()
    counts = {}
    for r in rows:
        counts[r.category] = counts.get(r.category, 0) + 1

    verified_rows = [
        r for r in rows
        if _is_currently_verified(r)
    ]
    districts = sorted({r.district for r in verified_rows if r.district})
    cities = sorted({r.city for r in verified_rows if r.city})
    verified_districts_by_state = {}
    verified_localities_by_state_district = {}
    for row in verified_rows:
        if row.state and row.district:
            verified_districts_by_state.setdefault(row.state, set()).add(row.district)
        if row.state and row.district and row.locality:
            key = f"{row.state}|{row.district}"
            verified_localities_by_state_district.setdefault(key, set()).add(row.locality)
    return {
        "categories": [
            {
                **c,
                "count": sum(1 for r in verified_rows if r.category == c["id"]),
                "pending_count": counts.get(c["id"], 0)
                - sum(1 for r in verified_rows if r.category == c["id"]),
            }
            for c in SUPPORT_CATEGORIES
        ],
        "problem_shortcuts": PROBLEM_SHORTCUTS,
        "states": ALL_STATES_AND_UTS,
        "indian_states": INDIA_STATES,
        "union_territories": INDIA_UNION_TERRITORIES,
        "verified_states": sorted({r.state for r in verified_rows if r.state}),
        "districts": districts,
        "cities": cities,
        "verified_districts_by_state": {
            state: sorted(values) for state, values in verified_districts_by_state.items()
        },
        "verified_localities_by_state_district": {
            key: sorted(values) for key, values in verified_localities_by_state_district.items()
        },
        "total_active": len(rows),
        "total_verified": len(verified_rows),
        "total_with_coordinates": sum(
            1 for r in verified_rows if r.latitude is not None and r.longitude is not None
        ),
    }


@router.get("/coverage")
def coverage_report(db: Session = Depends(get_db)):
    """Transparent coverage matrix for all 28 States and 8 UTs — zero fabricated entries."""
    rows = db.query(SupportResource).filter(SupportResource.is_active == True).all()
    verified_rows = [
        r for r in rows
        if _is_currently_verified(r)
    ]
    national_verified = sum(1 for r in verified_rows if r.coverage == "national")
    items = []
    for place in ALL_STATES_AND_UTS:
        matching = [r for r in rows if r.state and r.state.strip().lower() == place.lower()]
        verified_matching = [
            r for r in matching
            if _is_currently_verified(r)
        ]
        v_count = len(verified_matching)
        p_count = len(matching) - v_count
        verified_categories = sorted({r.category for r in verified_matching if r.category})
        items.append({
            "name": place,
            "type": "state" if place in INDIA_STATES else "union_territory",
            "verified_state_records": v_count,
            "pending_state_records": p_count,
            "categories_covered": len(verified_categories),
            "verified_categories": verified_categories,
            "verified_districts": sorted({r.district for r in verified_matching if r.district}),
            "district_research_required": not any(r.district for r in verified_matching),
            "national_records_available": national_verified,
            "coverage_status": "verified_state_entries" if v_count > 0 else "national_only_needs_research",
        })
    return {
        "total_states": len(INDIA_STATES),
        "total_union_territories": len(INDIA_UNION_TERRITORIES),
        "states_with_verified_specific_entries": sum(1 for i in items if i["verified_state_records"] > 0),
        "states_needing_state_research": sum(1 for i in items if i["verified_state_records"] == 0),
        "national_verified_resources": national_verified,
        "regions": items,
    }


@router.get("/resources", response_model=List[SupportResourceOut])
def search_resources(
    q: Optional[str] = Query(None, max_length=120),
    category: Optional[str] = Query(None, max_length=50),
    state: Optional[str] = Query(None, max_length=100),
    district: Optional[str] = Query(None, max_length=100),
    locality: Optional[str] = Query(None, max_length=120),
    city: Optional[str] = Query(None, max_length=100),
    verified_only: bool = Query(False),
    include_national: bool = Query(True),
    lat: Optional[float] = Query(None, ge=-90, le=90),
    lng: Optional[float] = Query(None, ge=-180, le=180),
    max_distance_km: Optional[float] = Query(None, ge=0.5, le=2500),
    db: Session = Depends(get_db),
):
    query = db.query(SupportResource).filter(SupportResource.is_active == True)
    if category:
        query = query.filter(SupportResource.category == category)
    if verified_only:
        query = _verified_resource_query(query)

    if state and state.strip():
        st = f"%{state.strip()}%"
        if include_national:
            query = query.filter(or_(SupportResource.state.ilike(st), SupportResource.coverage == "national"))
        else:
            query = query.filter(SupportResource.state.ilike(st))

    if district and district.strip():
        dist = f"%{district.strip()}%"
        if include_national:
            query = query.filter(or_(SupportResource.district.ilike(dist), SupportResource.city.ilike(dist), SupportResource.coverage == "national"))
        else:
            query = query.filter(or_(SupportResource.district.ilike(dist), SupportResource.city.ilike(dist)))

    if city and city.strip():
        ct = f"%{city.strip()}%"
        if include_national:
            query = query.filter(or_(SupportResource.city.ilike(ct), SupportResource.coverage == "national"))
        else:
            query = query.filter(SupportResource.city.ilike(ct))

    if locality and locality.strip():
        loc = f"%{locality.strip()}%"
        query = query.filter(or_(SupportResource.locality.ilike(loc), SupportResource.address.ilike(loc)))

    if q and q.strip():
        like = f"%{q.strip()}%"
        query = query.filter(
            or_(
                SupportResource.name.ilike(like),
                SupportResource.description.ilike(like),
                SupportResource.problem_tags.ilike(like),
                SupportResource.subcategory.ilike(like),
                SupportResource.address.ilike(like),
                SupportResource.state.ilike(like),
                SupportResource.district.ilike(like),
                SupportResource.city.ilike(like),
                SupportResource.contact_phone.ilike(like),
            )
        )

    rows = query.all()
    if verified_only:
        rows = [resource for resource in rows if _is_currently_verified(resource)]
    results: List[SupportResourceOut] = []
    has_coords = lat is not None and lng is not None

    for r in rows:
        out = SupportResourceOut.model_validate(r)
        resource_verified = _is_currently_verified(r)
        if not resource_verified:
            out.is_verified = False
            if out.verification_status == "verified":
                out.verification_status = "pending"
            out.last_verified_date = None
            if r.is_verified and not is_permitted_official_source_url(r.official_source_url or ""):
                out.verification_note = "Source is not on the permitted official-source list; verification is pending."
            out.contact_phone = None
            out.contact_email = None
            out.address = None
            out.opening_hours = None
            out.latitude = None
            out.longitude = None
            out.coordinate_source = None
        if has_coords and max_distance_km is not None and not resource_verified and r.coverage != "national":
            continue
        if has_coords and resource_verified and r.latitude is not None and r.longitude is not None:
            out.distance_km = haversine_km(lat, lng, r.latitude, r.longitude)
            if max_distance_km is not None and out.distance_km > max_distance_km and r.coverage != "national":
                continue
        results.append(out)

    # Sort: verified first -> nearest with distance_km -> national -> name
    if has_coords:
        results.sort(
            key=lambda x: (
                0 if x.is_verified and x.verification_status == "verified" else 1,
                0 if x.distance_km is not None else 1,
                x.distance_km if x.distance_km is not None else 99999.0,
                0 if x.coverage == "national" else 1,
                x.name.lower(),
            )
        )
    else:
        results.sort(
            key=lambda x: (
                0 if x.is_verified and x.verification_status == "verified" else 1,
                0 if x.coverage == "national" else 1,
                x.name.lower(),
            )
        )
    return results


@router.get("/offline-pack")
def offline_pack(db: Session = Depends(get_db)):
    """Cacheable offline bundle of verified official national helplines & safety steps."""
    national_query = (
        db.query(SupportResource)
        .filter(
            SupportResource.is_active == True,
            SupportResource.coverage == "national",
        )
        .order_by(SupportResource.category.asc(), SupportResource.name.asc())
    )
    national = [
        resource for resource in _verified_resource_query(national_query).all()
        if _is_currently_verified(resource)
    ]
    return {
        "policy_version": "verified-directory-v2",
        "cached_resources": [SupportResourceOut.model_validate(r).model_dump(mode="json") for r in national],
        "safety_steps_en": [
            "Move to a safer, well-lit public place or near someone you trust.",
            "Call Emergency 112 immediately if you face violence, injury, or active danger.",
            "Use only contact numbers shown on a verified official resource page.",
            "If you cannot speak safely, send your prepared SMS to a trusted contact using cellular signal.",
        ],
        "safety_steps_hi": [
            "किसी सुरक्षित, रोशनी वाली सार्वजनिक जगह या भरोसेमंद व्यक्ति के पास जाएँ।",
            "तुरंत खतरा, हिंसा या चोट होने पर 112 पर कॉल करें।",
            "केवल सत्यापित आधिकारिक संसाधन पर दिए गए नंबर का उपयोग करें।",
            "यदि बोलना सुरक्षित न हो, तो मोबाइल नेटवर्क होने पर भरोसेमंद व्यक्ति को तैयार SMS भेजें।",
        ],
    }


@router.get("/nearby-osm")
def nearby_osm(
    lat: float = Query(..., ge=-90, le=90),
    lng: float = Query(..., ge=-180, le=180),
    place_type: str = Query("police", description="police | hospital | courthouse | social_facility | government"),
    radius_m: int = Query(5000, ge=500, le=15000),
):
    return find_nearby_osm_places(lat=lat, lng=lng, place_type=place_type, radius_m=radius_m)
