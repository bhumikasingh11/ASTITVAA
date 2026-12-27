import os
import tempfile
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

# Override DB & private upload dir BEFORE importing app modules
_tmp_dir = tempfile.mkdtemp(prefix="astitva_test_")
os.environ["DATABASE_URL"] = f"sqlite:///{os.path.join(_tmp_dir, 'test.db')}"
os.environ["PRIVATE_UPLOAD_DIR"] = os.path.join(_tmp_dir, "private_uploads")
os.environ["JWT_SECRET_KEY"] = "test-jwt-secret-key-astitva-v2"

from app.config import settings
settings.PRIVATE_UPLOAD_DIR = os.environ["PRIVATE_UPLOAD_DIR"]

from app.database import Base, get_db
from app.main import app
from app.models.user import User
from app.models.profile import Profile
from app.models.story import Story
from app.routers import help_directory
from app.services.migrations import run_safe_migrations
from app.services.security import create_access_token, hash_password

test_engine = create_engine(
    os.environ["DATABASE_URL"], connect_args={"check_same_thread": False}
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db


@pytest.fixture(scope="session", autouse=True)
def setup_db():
    Base.metadata.create_all(bind=test_engine)
    run_safe_migrations(test_engine)
    db = TestingSessionLocal()
    try:
        help_directory.seed_verified_resources_if_empty(db)
    finally:
        db.close()
    yield
    Base.metadata.drop_all(bind=test_engine)


@pytest.fixture()
def db_session():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


@pytest.fixture()
def client():
    return TestClient(app)


def _create_user(db, email, name, role="user"):
    u = db.query(User).filter(User.email == email).first()
    if not u:
        u = User(
            full_name=name,
            email=email,
            password_hash=hash_password("Test@1234"),
            preferred_language="en",
            role=role,
        )
        db.add(u)
        db.flush()
        db.add(Profile(user_id=u.id))
        db.add(Story(user_id=u.id))
        db.commit()
        db.refresh(u)
    return u, {"Authorization": f"Bearer {create_access_token(u.id)}"}


@pytest.fixture()
def user_a(db_session):
    return _create_user(db_session, "worker_a@test.astitva", "Worker A", role="user")


@pytest.fixture()
def user_b(db_session):
    return _create_user(db_session, "worker_b@test.astitva", "Worker B", role="user")


@pytest.fixture()
def admin_user(db_session):
    return _create_user(db_session, "admin@test.astitva", "Admin User", role="admin")
