import os
import logging

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from sqlalchemy.exc import SQLAlchemyError

from app.config import settings
from app.database import Base, SessionLocal, engine
from app import models  # noqa: F401
from app.routers import (
    auth,
    profile,
    skills,
    experiences,
    story,
    explore,
    id_card,
    translation,
    saathi,
    services,
    audio,
    cases,
    help_directory,
    sos,
    admin,
)
from app.routers import community
from app.services.migrations import run_safe_migrations


logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("astitva")


app = FastAPI(
    title="Astitva API",
    description="Digital Identity & Support Platform for Blue-Collar Workers",
    version="1.0.0",
)


# ---------------------------------------------------------
# CORS
# ---------------------------------------------------------

_cors_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

# Add configured frontend URLs if they exist
for origin in [
    getattr(settings, "effective_frontend_url", None),
    getattr(settings, "FRONTEND_URL", None),
]:
    if origin and origin not in _cors_origins:
        _cors_origins.append(origin)


app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------
# Static files
# ---------------------------------------------------------

static_dir = os.path.join(os.path.dirname(__file__), "static")

os.makedirs(
    os.path.join(static_dir, "uploads"),
    exist_ok=True,
)

app.mount(
    "/static",
    StaticFiles(directory=static_dir),
    name="static",
)


# ---------------------------------------------------------
# Startup
# ---------------------------------------------------------

@app.on_event("startup")
def on_startup():
    try:
        os.makedirs(settings.PRIVATE_UPLOAD_DIR, exist_ok=True)
        Base.metadata.create_all(bind=engine)
        applied = run_safe_migrations(engine)
        if applied:
            logger.info("Applied additive migrations: %s", ", ".join(applied))
        db = SessionLocal()
        try:
            added = help_directory.seed_verified_resources_if_empty(db)
            if added:
                logger.info("Seeded %d verified official support resources.", added)
        finally:
            db.close()
        logger.info("Database tables ready.")
    except SQLAlchemyError as e:
        logger.error(f"Database initialization failed: {e}", exc_info=True)


# ---------------------------------------------------------
# Error handlers
# ---------------------------------------------------------

@app.exception_handler(RequestValidationError)
async def validation_exception_handler(
    request: Request,
    exc: RequestValidationError,
):
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={
            "detail": (
                "Some information you provided is invalid. "
                "Please check the form and try again."
            )
        },
    )


@app.exception_handler(SQLAlchemyError)
async def db_exception_handler(
    request: Request,
    exc: SQLAlchemyError,
):
    logger.error(
        "Database error on %s %s: %s",
        request.method,
        request.url.path,
        exc,
        exc_info=True,
    )

    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "detail": (
                "Something went wrong on our end. "
                "Please try again shortly."
            )
        },
    )


@app.exception_handler(Exception)
async def generic_exception_handler(
    request: Request,
    exc: Exception,
):
    logger.error(
        f"Unhandled error: {exc}",
        exc_info=True,
    )

    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "detail": (
                "An unexpected error occurred. "
                "Please try again."
            )
        },
    )


# ---------------------------------------------------------
# Basic routes
# ---------------------------------------------------------

@app.get("/")
def root():
    return {
        "status": "ok",
        "service": "Astitva API",
    }


@app.get("/api/health")
def health():
    return {
        "status": "healthy",
    }


# ---------------------------------------------------------
# Routers
# ---------------------------------------------------------

app.include_router(auth.router)
app.include_router(profile.router)
app.include_router(skills.router)
app.include_router(experiences.router)
app.include_router(story.router)
app.include_router(explore.router)
app.include_router(id_card.router)
app.include_router(translation.router)
app.include_router(saathi.router)
app.include_router(services.router)
app.include_router(community.router)
app.include_router(audio.router)
app.include_router(cases.router)
app.include_router(help_directory.router)
app.include_router(sos.router)
app.include_router(admin.router)