"""
Separate LIVE MyMemory API verification test (requires internet access).

Run directly:
  python -m tests.test_translation_live

Or via pytest:
  $env:RUN_LIVE_TRANSLATION_TEST="1"; pytest tests/test_translation_live.py -v
"""
import os
import pytest

from app.services.translate_service import translate_text


def _run_live_checks():
    en_src = "My contractor has not paid ₹15,000 wages since 01/03/2026. Call 9876543210."
    r_hi = translate_text(en_src, target_language="hi", source_language="en")
    print("EN -> HI:", r_hi)
    assert not r_hi["fallback"], f"EN->HI failed: {r_hi['error']}"
    assert "₹15,000" in r_hi["translated_text"]
    assert "01/03/2026" in r_hi["translated_text"]
    assert "9876543210" in r_hi["translated_text"]

    hi_src = "मेरे ठेकेदार ने तीन महीने से मेरा वेतन नहीं दिया है।"
    r_en = translate_text(hi_src, target_language="en")
    print("HI -> EN:", r_en)
    assert not r_en["fallback"], f"HI->EN failed: {r_en['error']}"
    assert r_en["detected_source_language"] == "hi"
    assert len(r_en["translated_text"].strip()) > 5

    print("LIVE MYMEMORY TESTS PASSED.")


@pytest.mark.skipif(
    os.getenv("RUN_LIVE_TRANSLATION_TEST") != "1",
    reason="Set RUN_LIVE_TRANSLATION_TEST=1 to run live MyMemory API checks.",
)
def test_live_mymemory_api():
    _run_live_checks()


if __name__ == "__main__":
    _run_live_checks()
