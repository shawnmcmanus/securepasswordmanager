import os
import sys
import base64
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from argon2 import PasswordHasher

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

# Ensure app.core.database doesn't raise on import.
os.environ.setdefault("DATABASE_URL", "sqlite+pysqlite:///:memory:")

from app.core.database import Base  # noqa: E402
from app.core.database import get_db  # noqa: E402
from app.main import app  # noqa: E402
from app.models import user as user_model  # noqa: F401, E402
from app.models.user import User  # noqa: E402
from app.models import refresh_token as refresh_token_model  # noqa: F401, E402


@pytest.fixture(scope="session")
def engine():
    engine = create_engine(
        "sqlite+pysqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=engine)
    yield engine
    Base.metadata.drop_all(bind=engine)


@pytest.fixture
def db_session(engine):
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


@pytest.fixture
def client(db_session):
    def override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


# -------------------------------------------------------------------
# Test user constants — shared across test files
# -------------------------------------------------------------------
TEST_EMAIL = "testuser@example.com"
TEST_AUTH_KEY = "test-auth-key-derived-from-kdf"
TEST_SALT = base64.b64encode(b"a" * 32).decode("utf-8")  # deterministic for tests

ph = PasswordHasher(time_cost=3, memory_cost=65536, parallelism=4)


@pytest.fixture
def test_user(db_session):
    """
    Insert a test user with a properly Argon2id-hashed password_verifier.
    Mirrors exactly what your registration endpoint stores.
    Cleans up after each test to keep the DB fresh.
    """
    verifier_hash = ph.hash(TEST_AUTH_KEY).encode("utf-8")
    salt_bytes = base64.b64decode(TEST_SALT)

    user = User(
        name="Test User",
        email=TEST_EMAIL,
        password_verifier=verifier_hash,
        password_salt=salt_bytes,
        kdf_algorithm="argon2id",
        kdf_iterations=3,
        kdf_memory=65536,
        mfa_enabled=False,
        mfa_setup=False,
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)

    yield user

    # Cleanup — remove user after each test so tests don't bleed into each other
    db_session.delete(user)
    db_session.commit()
