"""
Comprehensive Astitva v2 Test Suite.
Run from backend/:  pytest -v
"""
import io
import uuid
from datetime import date
from unittest.mock import MagicMock, patch

from app.models.support_resource import SupportResource
from app.services.translate_service import (
    detect_language,
    protect_entities,
    restore_entities,
    translate_text,
)
from app.data.verified_resources import filter_verified_references

# Minimal valid 1x1 PNG magic bytes
VALID_PNG = (
    b"\x89PNG\r\n\x1a\n"
    b"\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x02\x00\x00\x00\x90wS\xde"
    b"\x00\x00\x00\x0cIDATx\x9cc\xf8\xcf\xc0\x00\x00\x03\x01\x01\x00\x18\xdd\x8d\xb0"
    b"\x00\x00\x00\x00IEND\xaeB`\x82"
)


# ---------------------------------------------------------
# 1. Existing feature regression & health
# ---------------------------------------------------------
def test_health_and_existing_public_routes(client):
    assert client.get("/api/health").status_code == 200
    assert client.get("/api/explore").status_code == 200
    assert client.get("/api/community/issues").status_code == 200


def test_register_cannot_escalate_role(client):
    email = f"new_{uuid.uuid4().hex[:8]}@test.astitva"
    resp = client.post(
        "/api/auth/register",
        json={
            "full_name": "Test Worker",
            "email": email,
            "password": "Password123",
            "confirm_password": "Password123",
            "role": "admin",
        },
    )
    assert resp.status_code == 201
    data = resp.json()
    assert data["user"]["role"] == "user"


def test_existing_profile_and_saathi_analyze(client, user_a):
    _u, headers = user_a
    prof = client.get("/api/profile/me", headers=headers)
    assert prof.status_code == 200

    res = client.post(
        "/api/saathi/analyze",
        json={"text": "My contractor has not paid ₹12,000 wages for 2 months.", "pathway": "worker"},
        headers=headers,
    )
    assert res.status_code == 200
    body = res.json()
    assert "ai_response" in body
    assert isinstance(body["help_resources"], list)
    assert len(body["help_resources"]) >= 1  # regression fix for legacy empty help_resources bug


# ---------------------------------------------------------
# 2. Language detection & entity-preserving translation
# ---------------------------------------------------------
def test_language_detection_hi_en_hinglish():
    assert detect_language("मेरे ठेकेदार ने 3 महीने से वेतन नहीं दिया") == "hi"
    assert detect_language("Mera thekedar nahi de raha paisa 3 mahine se") == "hi-Latn"
    assert detect_language("My employer has withheld my salary for three months.") == "en"


def test_entity_preservation_roundtrip():
    src = "Call Ramesh on 9876543210 about ₹15,000 due since 12/05/2026 under AST-2026-0001."
    protected, mapping = protect_entities(src, extra_names=["Ramesh"])
    assert "9876543210" not in protected
    assert "₹15,000" not in protected
    assert "12/05/2026" not in protected
    assert "AST-2026-0001" not in protected
    assert "Ramesh" not in protected
    restored = restore_entities(protected, mapping)
    assert restored == src


def test_translation_failure_and_retry_behavior():
    from app.services.translate_service import reset_quota_and_cache_for_tests
    reset_quota_and_cache_for_tests()
    with patch("app.services.translate_service.requests.get") as mock_get:
        mock_get.side_effect = RuntimeError("network down")
        res = translate_text("My wages of ₹10,000 are unpaid.", target_language="hi", source_language="en", max_retries=1)
        assert res["fallback"] is True
        assert res["failed"] is True
        assert res["translated_text"] == "My wages of ₹10,000 are unpaid."
        assert mock_get.call_count == 2  # initial + 1 retry


def test_translation_success_preserves_entities():
    from app.services.translate_service import reset_quota_and_cache_for_tests
    reset_quota_and_cache_for_tests()
    mock_resp = MagicMock()
    mock_resp.status_code = 200
    mock_resp.raise_for_status.return_value = None
    mock_resp.json.return_value = {
        "responseStatus": 200,
        "responseData": {"translatedText": "मेरा __ASTENT0__ बकाया है __ASTENT1__"},
    }
    with patch("app.services.translate_service.requests.get", return_value=mock_resp):
        res = translate_text("My ₹15,000 is unpaid since 01/03/2026", target_language="hi", source_language="en")
        assert res["fallback"] is False
        assert "₹15,000" in res["translated_text"]
        assert "01/03/2026" in res["translated_text"]


def test_saathi_language_switch_endpoint(client):
    plan = {
        "reply": "Keep your payment records safe.",
        "summary": "Your salary of ₹18,000 is pending.",
        "category": "Unpaid Wages / Payment",
        "urgency": "normal",
        "immediate_safety": "Stay safe.",
        "rights_explanation": "Code on Wages, 2019 may be relevant.",
        "support_checklist": ["Save messages", "Write down dates"],
        "evidence_to_preserve": ["Payment receipts"],
        "follow_up_questions": ["When were you last paid?"],
        "help_type": "Labour support",
        "safety_note": "Call 112 in immediate danger.",
        "next_choices": ["Draft a complaint"],
        "official_references": [],
        "support_mood": "financial",
        "support_message": "We are here with you.",
    }
    resp = client.post(
        "/api/saathi/translate-plan",
        json={"ai_response": plan, "source_language": "en", "target_language": "hi"},
    )
    assert resp.status_code == 200
    assert "translation" in resp.json()


# ---------------------------------------------------------
# 3. My Cases: creation, idempotency, ownership, evidence, PDF
# ---------------------------------------------------------
def test_case_lifecycle_ownership_evidence_pdf(client, user_a, user_b, admin_user):
    _ua, headers_a = user_a
    _ub, headers_b = user_b
    _adm, headers_admin = admin_user

    idem = f"idem-{uuid.uuid4().hex}"
    payload = {
        "idempotency_key": idem,
        "pathway": "worker",
        "category": "Unpaid Wages / Payment",
        "title": "Pending wages for Mason work",
        "description": "Contractor withheld ₹24,000 for 2 months at construction site.",
        "location_text": "Indore, MP",
        "amount_disputed": "₹24,000",
        "submit_immediately": False,
    }
    c1 = client.post("/api/cases", json=payload, headers=headers_a)
    assert c1.status_code == 201
    case_a = c1.json()
    assert case_a["case_code"].startswith("AST-")
    assert case_a["status"] == "draft"

    # Idempotency returns same case, not duplicate
    c1_dup = client.post("/api/cases", json=payload, headers=headers_a)
    assert c1_dup.status_code == 201
    assert c1_dup.json()["id"] == case_a["id"]

    # Content-hash duplicate blocked without same idempotency key
    payload2 = dict(payload)
    payload2["idempotency_key"] = f"idem-{uuid.uuid4().hex}"
    c_dup_hash = client.post("/api/cases", json=payload2, headers=headers_a)
    assert c_dup_hash.status_code == 409

    # Ownership: User B CANNOT view, edit, upload, or download PDF of User A's case
    assert client.get(f"/api/cases/{case_a['id']}", headers=headers_b).status_code == 403
    assert client.put(f"/api/cases/{case_a['id']}", json={"title": "Hacked"}, headers=headers_b).status_code == 403
    assert client.get(f"/api/cases/{case_a['id']}/pdf", headers=headers_b).status_code == 403

    # Upload spoofed invalid evidence -> 400
    bad = client.post(
        f"/api/cases/{case_a['id']}/evidence",
        files={"file": ("evil.png", io.BytesIO(b"not-actually-a-png"), "image/png")},
        headers=headers_a,
    )
    assert bad.status_code == 400

    # Upload valid PNG evidence -> 201 + SHA-256
    ev = client.post(
        f"/api/cases/{case_a['id']}/evidence",
        files={"file": ("receipt.png", io.BytesIO(VALID_PNG), "image/png")},
        data={"caption": "Attendance photo"},
        headers=headers_a,
    )
    assert ev.status_code == 201
    ev_id = ev.json()["id"]
    assert len(ev.json()["sha256_hash"]) == 64

    # Private evidence download: User B blocked (403), Owner allowed (200), Admin allowed (200)
    assert client.get(f"/api/cases/{case_a['id']}/evidence/{ev_id}", headers=headers_b).status_code == 403
    dl_owner = client.get(f"/api/cases/{case_a['id']}/evidence/{ev_id}", headers=headers_a)
    assert dl_owner.status_code == 200
    assert dl_owner.headers.get("x-content-type-options") == "nosniff"
    assert dl_owner.headers.get("cache-control") == "no-store"
    assert client.get(f"/api/cases/{case_a['id']}/evidence/{ev_id}", headers=headers_admin).status_code == 200

    # Submit draft
    sub = client.post(f"/api/cases/{case_a['id']}/submit", headers=headers_a)
    assert sub.status_code == 200
    assert sub.json()["status"] == "submitted"

    # Normal user forbidden on admin endpoints (backend RBAC)
    assert client.get("/api/admin/stats", headers=headers_a).status_code == 403
    assert client.patch(f"/api/admin/cases/{case_a['id']}/status", json={"status": "resolved"}, headers=headers_a).status_code == 403

    # Admin workflow: under_review + internal remark + resolved + audit log
    adm_upd = client.patch(
        f"/api/admin/cases/{case_a['id']}/status",
        json={"status": "under_review", "remark": "Reviewing submitted details."},
        headers=headers_admin,
    )
    assert adm_upd.status_code == 200
    assert adm_upd.json()["status"] == "under_review"

    int_rem = client.post(
        f"/api/admin/cases/{case_a['id']}/remarks",
        json={"message": "Internal verifier note.", "is_internal": True},
        headers=headers_admin,
    )
    assert int_rem.status_code == 201

    # User A must NOT see internal remarks
    owner_view = client.get(f"/api/cases/{case_a['id']}", headers=headers_a).json()
    assert all(not u["is_internal"] for u in owner_view["updates"])
    assert all("Internal verifier note." not in u["message"] for u in owner_view["updates"])

    # Admin sees audit logs
    logs = client.get("/api/admin/audit-logs", headers=headers_admin)
    assert logs.status_code == 200
    assert any(l["action"] == "case_status_changed" for l in logs.json())

    # PDF generation
    pdf_resp = client.get(f"/api/cases/{case_a['id']}/pdf", headers=headers_a)
    assert pdf_resp.status_code == 200
    assert pdf_resp.headers["content-type"] == "application/pdf"
    assert pdf_resp.content.startswith(b"%PDF-")


# ---------------------------------------------------------
# 4. Find Help directory & Admin resource management
# ---------------------------------------------------------
def test_find_help_search_and_verified_filter(client, admin_user):
    _adm, headers_admin = admin_user
    meta = client.get("/api/help/meta")
    assert meta.status_code == 200
    assert meta.json()["total_verified"] >= 3
    coverage = client.get("/api/help/coverage").json()
    assert coverage["total_states"] == 28
    assert coverage["total_union_territories"] == 8
    assert len(coverage["regions"]) == 36

    labour = client.get(
        "/api/help/resources",
        params={"category": "labour_office", "verified_only": True},
    )
    assert labour.status_code == 200
    assert len(labour.json()) >= 1
    assert all(
        r["is_verified"] and r["verification_status"] == "verified" and r["last_verified_date"]
        for r in labour.json()
    )

    emergency = client.get("/api/help/resources", params={"category": "emergency", "verified_only": True})
    assert emergency.status_code == 200
    assert any(r["contact_phone"] == "112" for r in emergency.json())
    assert client.get("/api/help/resources", params={"q": "no matching official resource"}).json() == []
    child_pending = client.get(
        "/api/help/resources",
        params={"q": "Child Helpline", "verified_only": False},
    ).json()
    assert child_pending
    assert all(resource["contact_phone"] is None and not resource["is_verified"] for resource in child_pending)
    assert client.get("/api/help/resources", params={"q": "Child Helpline", "verified_only": True}).json() == []

    offline_pack = client.get("/api/help/offline-pack").json()
    assert offline_pack["policy_version"] == "verified-directory-v2"
    assert all(
        resource["is_verified"] and resource["verification_status"] == "verified"
        for resource in offline_pack["cached_resources"]
    )
    assert {resource["contact_phone"] for resource in offline_pack["cached_resources"] if resource["contact_phone"]} == {"112"}

    # Admin creates unverified NGO -> hidden when verified_only=true
    created = client.post(
        "/api/admin/resources",
        json={
            "name": "Local Pending Test Aid",
            "category": "verified_ngo",
            "coverage": "city",
            "state": "Maharashtra",
            "city": "Pune",
            "description": "Pending verification test record.",
            "official_source_url": "https://example.org/pending",
            "is_verified": False,
            "contact_phone": "1234567890",
        },
        headers=headers_admin,
    )
    assert created.status_code == 201
    rid = created.json()["id"]

    v_only = client.get("/api/help/resources", params={"q": "Local Pending Test Aid", "verified_only": True}).json()
    assert len(v_only) == 0
    all_res = client.get("/api/help/resources", params={"q": "Local Pending Test Aid", "verified_only": False}).json()
    assert len(all_res) == 1
    assert all_res[0]["contact_phone"] is None
    assert all_res[0]["latitude"] is None

    # Deactivation preserves the database record rather than deleting it.
    assert client.delete(f"/api/admin/resources/{rid}", headers=headers_admin).json()["record_retained"] is True
    assert client.get("/api/help/resources", params={"q": "Local Pending Test Aid", "verified_only": False}).json() == []
    retained = client.get("/api/admin/resources", headers=headers_admin).json()
    assert any(resource["id"] == rid and not resource["is_active"] for resource in retained)


def test_admin_cannot_create_verified_resource_without_provenance(client, admin_user):
    _admin, headers = admin_user
    response = client.post(
        "/api/admin/resources",
        headers=headers,
        json={
            "name": "Unproven Test Resource",
            "category": "labour_office",
            "coverage": "national",
            "description": "Test resource with incomplete verification provenance.",
            "official_source_url": "https://example.org/source",
            "is_verified": True,
            "verification_status": "verified",
        },
    )
    assert response.status_code == 422

    invalid_coordinates = client.post(
        "/api/admin/resources",
        headers=headers,
        json={
            "name": "Incomplete Coordinate Test",
            "category": "labour_office",
            "description": "Latitude without longitude must be rejected.",
            "official_source_url": "https://example.org/source",
            "latitude": 28.6,
        },
    )
    assert invalid_coordinates.status_code == 422

    missing_coordinate_source = client.post(
        "/api/admin/resources",
        headers=headers,
        json={
            "name": "Unattributed Coordinate Test",
            "category": "labour_office",
            "description": "Coordinates without provenance must be rejected.",
            "official_source_url": "https://example.org/source",
            "latitude": 28.6,
            "longitude": 77.2,
        },
    )
    assert missing_coordinate_source.status_code == 422


def test_help_nearby_filters_and_sorts_verified_resources(client, db_session):
    date_checked = date.today()
    resources = [
        SupportResource(
            name="Nearby Fixture A",
            category="labour_office",
            coverage="district",
            state="Test State",
            district="Test District",
            description="Temporary test fixture for nearby ordering.",
            official_source_url="https://labour.gov.in/",
            source_name="Test-only fixture",
            verification_note="Temporary database fixture; not a production resource.",
            verification_status="verified",
            is_verified=True,
            last_verified_date=date_checked,
            latitude=28.61,
            longitude=77.21,
            coordinate_source="official_published",
        ),
        SupportResource(
            name="Nearby Fixture B",
            category="labour_office",
            coverage="district",
            state="Test State",
            district="Test District",
            description="Temporary test fixture for nearby ordering.",
            official_source_url="https://labour.gov.in/",
            source_name="Test-only fixture",
            verification_note="Temporary database fixture; not a production resource.",
            verification_status="verified",
            is_verified=True,
            last_verified_date=date_checked,
            latitude=28.62,
            longitude=77.22,
            coordinate_source="official_published",
        ),
    ]
    db_session.add_all(resources)
    db_session.commit()
    try:
        response = client.get(
            "/api/help/resources",
            params={
                "state": "Test State",
                "district": "Test District",
                "verified_only": True,
                "lat": 28.6,
                "lng": 77.2,
                "max_distance_km": 5,
                "include_national": False,
            },
        )
        assert response.status_code == 200
        rows = response.json()
        assert [row["name"] for row in rows] == ["Nearby Fixture A", "Nearby Fixture B"]
        assert rows[0]["distance_km"] < rows[1]["distance_km"]
    finally:
        for resource in resources:
            db_session.delete(resource)
        db_session.commit()


def test_sos_contacts_are_authenticated_and_owner_private(client, user_a, user_b):
    _user_a, headers_a = user_a
    _user_b, headers_b = user_b

    assert client.get("/api/sos/contacts").status_code == 401
    invalid_phone = client.post(
        "/api/sos/contacts",
        headers=headers_a,
        json={"name": "Bad Phone", "phone": "abc"},
    )
    assert invalid_phone.status_code == 422

    created = client.post(
        "/api/sos/contacts",
        headers=headers_a,
        json={"name": "Trusted Test Contact", "phone": "5550100"},
    )
    assert created.status_code == 201
    contact_id = created.json()["id"]
    assert client.get("/api/sos/contacts", headers=headers_b).json() == []
    assert client.get("/api/sos/contacts", headers=headers_a).json()[0]["id"] == contact_id

    # User B cannot edit or delete User A's contact
    assert (
        client.put(
            f"/api/sos/contacts/{contact_id}",
            headers=headers_b,
            json={"name": "Hijacked"},
        ).status_code
        == 404
    )
    assert client.delete(f"/api/sos/contacts/{contact_id}", headers=headers_b).status_code == 404

    # User A can edit their own contact
    updated = client.put(
        f"/api/sos/contacts/{contact_id}",
        headers=headers_a,
        json={"name": "Updated Contact", "phone": "+919876543210", "relationship": "Sister"},
    )
    assert updated.status_code == 200
    assert updated.json()["name"] == "Updated Contact"
    assert updated.json()["phone"] == "+919876543210"

    assert client.delete(f"/api/sos/contacts/{contact_id}", headers=headers_a).status_code == 200


def test_help_coverage_includes_categories_and_osm_handles_failure(client, monkeypatch):
    coverage = client.get("/api/help/coverage")
    assert coverage.status_code == 200
    data = coverage.json()
    assert len(data["regions"]) == 36
    assert all("categories_covered" in reg and "verified_categories" in reg for reg in data["regions"])

    # Simulate Overpass API failure; endpoint should return graceful fallback, not 500
    from app.services import overpass_service

    overpass_service.clear_overpass_cache()
    monkeypatch.setattr(overpass_service, "_last_call_ts", 0.0)

    def _fail_post(*args, **kwargs):
        raise ConnectionError("Simulated Overpass outage")

    monkeypatch.setattr(overpass_service.requests, "post", _fail_post)
    osm_resp = client.get("/api/help/nearby-osm", params={"lat": 28.61, "lng": 77.21, "place_type": "police"})
    assert osm_resp.status_code == 200
    osm_data = osm_resp.json()
    assert osm_data["places"] == []
    assert osm_data["fallback"] is True


# ---------------------------------------------------------
# 5. Grounding / hallucination filter
# ---------------------------------------------------------
def test_verified_reference_filter_blocks_hallucinations():
    bad_refs = [
        {"name": "Fake Helpline", "phone": "9999999999", "url": "https://fake-ngo.example/help"},
        {"name": "Emergency", "phone": "112", "url": "https://112.gov.in/"},
    ]
    safe = filter_verified_references(bad_refs)
    assert len(safe) == 1
    assert safe[0]["phone"] == "112"


# ---------------------------------------------------------
# 6. Digital ID, QR, PDF & Community
# ---------------------------------------------------------
def test_digital_id_qr_and_pdf_with_skills_and_experience(client, user_a, user_b):
    _ua, headers_a = user_a
    _ub, headers_b = user_b

    # Update profile, add public & private skill/experience
    upd = client.put(
        "/api/profile/me",
        headers=headers_a,
        json={
            "primary_occupation": "Electrician",
            "years_experience": 7,
            "current_city": "Indore",
            "photo_public": True,
            "location_public": True,
            "experience_public": True,
        },
    )
    assert upd.status_code == 200

    assert (
        client.post("/api/skills", headers=headers_a, json={"name": "House Wiring", "is_public": True}).status_code
        == 201
    )
    assert (
        client.post("/api/skills", headers=headers_a, json={"name": "Private Skill", "is_public": False}).status_code
        == 201
    )
    assert (
        client.post(
            "/api/experiences",
            headers=headers_a,
            json={"job_title": "Site Electrician", "organization": "Metro Works", "duration": "3 yrs", "is_public": True},
        ).status_code
        == 201
    )

    my_id = client.get("/api/id/me", headers=headers_a)
    assert my_id.status_code == 200
    public_id = my_id.json()["public_id"]

    # QR code PNG endpoint
    qr_resp = client.get(f"/api/id/{public_id}/qr")
    assert qr_resp.status_code == 200
    assert qr_resp.headers["content-type"] == "image/png"
    assert qr_resp.content.startswith(b"\x89PNG")

    # PDF download: owner allowed (200, valid PDF), other user forbidden (403)
    assert client.get(f"/api/id/{public_id}/pdf", headers=headers_b).status_code == 403
    pdf_resp = client.get(f"/api/id/{public_id}/pdf", headers=headers_a)
    assert pdf_resp.status_code == 200
    assert pdf_resp.headers["content-type"] == "application/pdf"
    assert pdf_resp.content.startswith(b"%PDF-")


def test_community_issue_response_and_report(client):
    created = client.post(
        "/api/community/issues",
        json={"category": "Wage & Payment Issues", "description": "Contractor delayed weekly wages by 15 days."},
    )
    assert created.status_code == 201
    issue_id = created.json()["id"]

    listed = client.get("/api/community/issues")
    assert listed.status_code == 200
    assert any(item["id"] == issue_id for item in listed.json())

    resp = client.post(
        f"/api/community/issues/{issue_id}/responses",
        json={"content": "You can check with the District Labour Office or call 15100 for legal aid."},
    )
    assert resp.status_code == 201
    resp_id = resp.json()["id"]

    responses = client.get(f"/api/community/issues/{issue_id}/responses")
    assert responses.status_code == 200
    assert any(r["id"] == resp_id for r in responses.json())

    rep = client.post("/api/community/reports", json={"issue_id": issue_id, "reason": "Spam test"})
    assert rep.status_code == 201
    assert rep.json()["status"] == "pending"
