import os
from typing import Optional
from fastapi import APIRouter, File, Form, HTTPException, UploadFile, status

from app.services.transcription_service import (
    ALLOWED_AUDIO_EXTS,
    MAX_AUDIO_BYTES,
    get_audio_config,
    transcribe_audio_bytes,
)

router = APIRouter(prefix="/api/audio", tags=["audio"])


@router.get("/config")
def audio_config():
    return get_audio_config()


@router.post("/transcribe")
async def transcribe(
    file: UploadFile = File(...),
    language: Optional[str] = Form(None),
):
    filename = file.filename or "recording.webm"
    ext = os.path.splitext(filename)[1].lower()
    if ext and ext not in ALLOWED_AUDIO_EXTS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported audio format. Please record using your microphone.",
        )

    audio_bytes = await file.read()
    if len(audio_bytes) > MAX_AUDIO_BYTES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Audio file is too large (maximum 10 MB).",
        )

    return transcribe_audio_bytes(audio_bytes, filename=filename, language_hint=language)
