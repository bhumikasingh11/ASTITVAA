import os
from functools import lru_cache
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # Database
    DATABASE_URL: str = "mysql+pymysql://root:password@localhost:3306/astitva"

    # Auth
    JWT_SECRET_KEY: str = "dev-secret-key-change-in-production-astitva"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days

    # Groq
    GROQ_API_KEY: str = ""
    GROQ_MODEL: str = "llama-3.3-70b-versatile"
    GROQ_WHISPER_MODEL: str = "whisper-large-v3-turbo"
    TRANSCRIPTION_PROVIDER: str = "groq_whisper"
    WHISPERLIVEKIT_WS_URL: str = ""

    # Private evidence storage (NEVER served via /static)
    PRIVATE_UPLOAD_DIR: str = os.path.join(
        os.path.dirname(os.path.dirname(__file__)), "private_uploads"
    )

    # MyMemory Free Translation API (no API key or billing account required)
    MYMEMORY_API_URL: str = "https://api.mymemory.translated.net/get"
    MYMEMORY_TIMEOUT_SECONDS: int = 10
    MYMEMORY_DAILY_CHAR_LIMIT: int = 5000

    # Google Maps
    GOOGLE_MAPS_API_KEY: str = ""

    # URLs
    FRONTEND_PUBLIC_URL: str = ""
    FRONTEND_URL: str = "http://localhost:5173"
    PUBLIC_PROFILE_BASE_URL: str = ""

    @property
    def effective_frontend_url(self) -> str:
        return (self.FRONTEND_PUBLIC_URL or self.FRONTEND_URL).rstrip("/")

    @property
    def effective_public_profile_base_url(self) -> str:
        if self.PUBLIC_PROFILE_BASE_URL:
            return self.PUBLIC_PROFILE_BASE_URL.rstrip("/")
        return f"{self.effective_frontend_url}/explore"

    class Config:
        env_file = ".env"
        extra = "ignore"


@lru_cache()
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
