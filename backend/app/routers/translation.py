from fastapi import APIRouter
from app.schemas.misc import TranslationRequest, TranslationResponse
from app.services.translate_service import detect_language, get_quota_status, translate_text

router = APIRouter(prefix="/api/translation", tags=["translation"])


@router.get("/status")
def translation_status():
    return {
        "provider": "mymemory",
        "api_key_required": False,
        "quota": get_quota_status(),
    }


@router.post("", response_model=TranslationResponse)
def translate(payload: TranslationRequest):
    result = translate_text(
        payload.text,
        target_language=payload.target_language,
        source_language=payload.source_language,
    )
    return TranslationResponse(
        original_text=payload.text,
        translated_text=result["translated_text"],
        detected_source_language=result["detected_source_language"],
        fallback=result["fallback"],
    )


@router.post("/detailed")
def translate_detailed(payload: TranslationRequest):
    result = translate_text(
        payload.text,
        target_language=payload.target_language,
        source_language=payload.source_language,
    )
    return {"original_text": payload.text, **result}


@router.post("/detect")
def detect(payload: dict):
    text = (payload.get("text") or "").strip()
    return {"language": detect_language(text)}
