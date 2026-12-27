"""
Mocked Automated Tests for MyMemory Translation Integration.
Run from backend/:  pytest tests/test_translation_mymemory.py -v
"""
from unittest.mock import MagicMock, patch
import pytest
import requests

from app.services import translate_service as ts


def _mock_mymemory(translated_text, status=200, http_status=200, quota_finished=False):
    resp = MagicMock()
    resp.status_code = http_status
    resp.raise_for_status.return_value = None
    resp.json.return_value = {
        "responseStatus": status,
        "quotaFinished": quota_finished,
        "responseData": {"translatedText": translated_text},
    }
    return resp


@pytest.fixture(autouse=True)
def clean_state():
    ts.reset_quota_and_cache_for_tests()
    yield
    ts.reset_quota_and_cache_for_tests()


def test_english_to_hindi_uses_mymemory_params():
    mock_resp = _mock_mymemory("मेरे नियोक्ता ने मेरा वेतन नहीं दिया है।")
    with patch("app.services.translate_service.requests.get", return_value=mock_resp) as mock_get:
        res = ts.translate_text("My employer has not paid my salary.", target_language="hi", source_language="en")
        assert res["fallback"] is False
        assert res["failed"] is False
        assert res["provider"] == "mymemory"
        assert res["translated_text"] == "मेरे नियोक्ता ने मेरा वेतन नहीं दिया है।"
        args, kwargs = mock_get.call_args
        assert args[0] == "https://api.mymemory.translated.net/get"
        assert kwargs["params"]["langpair"] == "en|hi"
        assert kwargs["params"]["mt"] == 1
        assert "key" not in kwargs["params"]


def test_hindi_to_english_auto_detected():
    mock_resp = _mock_mymemory("My contractor did not pay my wages.")
    with patch("app.services.translate_service.requests.get", return_value=mock_resp) as mock_get:
        res = ts.translate_text("मेरे ठेकेदार ने मेरी मजदूरी नहीं दी।", target_language="en")
        assert res["fallback"] is False
        assert res["detected_source_language"] == "hi"
        assert kwargs_langpair(mock_get) == "hi|en"


def kwargs_langpair(mock_get):
    return mock_get.call_args[1]["params"]["langpair"]


def test_hinglish_never_sent_as_auto_or_invalid_pair():
    with patch("app.services.translate_service.requests.get") as mock_get:
        res = ts.translate_text("Mera malik 3 mahine se paisa nahi de raha hai", target_language="en")
        assert res["detected_source_language"] == "hi-Latn"
        assert res["fallback"] is True
        assert res["failed"] is False
        assert res["translated_text"] == "Mera malik 3 mahine se paisa nahi de raha hai"
        mock_get.assert_not_called()

        res2 = ts.translate_text("Mera thekedar paisa nahi de raha", target_language="hi")
        assert res2["detected_source_language"] == "hi-Latn"
        assert res2["fallback"] is True
        assert res2["failed"] is False
        mock_get.assert_not_called()


def test_empty_input_makes_no_http_call():
    with patch("app.services.translate_service.requests.get") as mock_get:
        res = ts.translate_text("   ", target_language="hi")
        assert res["translated_text"] == "   "
        assert res["fallback"] is False
        assert res["chunks_used"] == 0
        mock_get.assert_not_called()


def test_long_text_and_hindi_utf8_chunking():
    # English > 500 bytes
    long_en = " ".join(["The contractor has delayed our wage payment for work completed at the site."] * 15)
    en_chunks = ts.split_into_utf8_chunks(long_en)
    assert len(en_chunks) > 1
    assert all(len(c.encode("utf-8")) <= ts.MAX_CHUNK_BYTES for c in en_chunks)

    # Hindi Devanagari (3 bytes/char) > 500 UTF-8 bytes even though char count < 500
    long_hi = " ".join(["मेरे ठेकेदार ने काम के पैसे अभी तक नहीं दिए हैं।"] * 5)
    assert len(long_hi.encode("utf-8")) > 500
    hi_chunks = ts.split_into_utf8_chunks(long_hi)
    assert len(hi_chunks) > 1
    assert all(len(c.encode("utf-8")) <= 500 for c in hi_chunks)

    mock_resp = _mock_mymemory("translated chunk")
    with patch("app.services.translate_service.requests.get", return_value=mock_resp) as mock_get:
        res = ts.translate_text(long_en, target_language="hi", source_language="en")
        assert res["fallback"] is False
        assert res["chunks_used"] == len(en_chunks)
        assert mock_get.call_count == len(en_chunks)


def test_api_timeout_graceful_fallback():
    with patch("app.services.translate_service.requests.get", side_effect=requests.exceptions.Timeout("timed out")) as mock_get:
        res = ts.translate_text("I need help with unpaid wages.", target_language="hi", source_language="en", max_retries=1)
        assert res["fallback"] is True
        assert res["failed"] is True
        assert res["translated_text"] == "I need help with unpaid wages."
        assert "timed out" in res["error"].lower()
        assert mock_get.call_count == 2


def test_invalid_api_response_rejected():
    bad_status = _mock_mymemory("bad", status=403)
    with patch("app.services.translate_service.requests.get", return_value=bad_status):
        res = ts.translate_text("Unsafe working conditions.", target_language="hi", source_language="en")
        assert res["fallback"] is True
        assert res["failed"] is True
        assert res["translated_text"] == "Unsafe working conditions."

    missing_data = MagicMock()
    missing_data.status_code = 200
    missing_data.raise_for_status.return_value = None
    missing_data.json.return_value = {"responseStatus": 200, "responseData": {}}
    with patch("app.services.translate_service.requests.get", return_value=missing_data):
        res2 = ts.translate_text("Workplace accident happened.", target_language="hi", source_language="en")
        assert res2["fallback"] is True
        assert res2["failed"] is True


def test_quota_exhaustion_http_429_warning_and_local_guard():
    # Upstream HTTP 429
    r429 = _mock_mymemory("", status=429, http_status=429)
    with patch("app.services.translate_service.requests.get", return_value=r429):
        res = ts.translate_text("Wages unpaid.", target_language="hi", source_language="en")
        assert res["quota_exhausted"] is True
        assert res["failed"] is True

    # MyMemory warning text inside HTTP 200
    warn = _mock_mymemory("MYMEMORY WARNING: YOU USED ALL AVAILABLE FREE TRANSLATIONS FOR TODAY.", status=200)
    with patch("app.services.translate_service.requests.get", return_value=warn):
        res2 = ts.translate_text("Need legal aid.", target_language="hi", source_language="en")
        assert res2["quota_exhausted"] is True
        assert res2["failed"] is True
        assert "MYMEMORY WARNING" not in res2["translated_text"]

    # Local 5,000 char/day quota guard
    with patch.object(ts, "_get_daily_limit", return_value=10), \
         patch("app.services.translate_service.requests.get") as mock_get:
        res3 = ts.translate_text("This message is longer than ten chars.", target_language="hi", source_language="en")
        assert res3["quota_exhausted"] is True
        assert res3["failed"] is True
        mock_get.assert_not_called()


def test_privacy_entities_masked_before_sending_and_restored():
    src = "Email worker@example.com, Aadhaar 1234 5678 9012, call 9876543210 for ₹15,000 due 12/05/2026 (AST-2026-0001)."

    def fake_get(_url, params=None, timeout=None):
        sent_q = params["q"]
        # Ensure PII / sensitive tokens NEVER leave backend unmasked
        assert "worker@example.com" not in sent_q
        assert "1234 5678 9012" not in sent_q
        assert "9876543210" not in sent_q
        assert "₹15,000" not in sent_q
        assert "12/05/2026" not in sent_q
        assert "AST-2026-0001" not in sent_q
        return _mock_mymemory(f"अनुवादित: {sent_q}")

    with patch("app.services.translate_service.requests.get", side_effect=fake_get):
        res = ts.translate_text(src, target_language="hi", source_language="en")
        assert res["fallback"] is False
        for token in ("worker@example.com", "1234 5678 9012", "9876543210", "₹15,000", "12/05/2026", "AST-2026-0001"):
            assert token in res["translated_text"]


def test_duplicate_translation_uses_cache():
    mock_resp = _mock_mymemory("भुगतान लंबित है।")
    with patch("app.services.translate_service.requests.get", return_value=mock_resp) as mock_get:
        r1 = ts.translate_text("Payment is pending.", target_language="hi", source_language="en")
        r2 = ts.translate_text("Payment is pending.", target_language="hi", source_language="en")
        assert r1["cached"] is False
        assert r2["cached"] is True
        assert mock_get.call_count == 1


def test_saathi_language_switch_preserves_conversation(client):
    mock_resp = _mock_mymemory("अनुवादित पाठ")
    with patch("app.services.translate_service.requests.get", return_value=mock_resp):
        plan = {
            "reply": "Keep your payment records safe.",
            "summary": "Your salary of ₹18,000 is pending.",
            "category": "Unpaid Wages / Payment",
            "urgency": "normal",
            "immediate_safety": "Stay safe.",
            "rights_explanation": "Code on Wages, 2019 may be relevant.",
            "support_checklist": ["Save messages", "Keep receipts"],
            "evidence_to_preserve": ["Payment receipts"],
            "follow_up_questions": ["When were you last paid?"],
            "help_type": "Labour support",
            "safety_note": "Call 112 in immediate danger.",
            "next_choices": ["Draft a complaint"],
            "official_references": [{"type": "phone", "name": "NALSA", "phone": "15100", "url": "https://nalsa.gov.in/", "description": "Legal aid"}],
            "support_mood": "financial",
            "support_message": "We are here with you.",
        }
        resp = client.post(
            "/api/saathi/translate-plan",
            json={"ai_response": plan, "source_language": "en", "target_language": "hi"},
        )
        assert resp.status_code == 200
        body = resp.json()
        assert body["translation"]["translated"] is True
        assert body["ai_response"]["official_references"][0]["phone"] == "15100"
        assert "अनुवादित" in body["ai_response"]["reply"]
