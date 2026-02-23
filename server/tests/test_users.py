import base64
from argon2 import PasswordHasher
from app.models.user import User

ph = PasswordHasher(time_cost=3, memory_cost=65536, parallelism=4)

# Valid payload matching the new UserCreate schema in main.py
VALID_PAYLOAD = {
    "email": "bob@example.com",
    "name": "Bob",
    "auth_key": "test-auth-key",
    "password_salt": base64.b64encode(b"a" * 32).decode("utf-8"),
    "kdf_algorithm": "argon2id",
    "kdf_iterations": 3,
    "kdf_memory": 65536,
}


def test_create_user_persists(db_session):
    """Direct DB insert still works with the existing User model."""
    user = User(
        name="Test User",
        email="test@example.com",
        password_verifier=b"verifier",
        password_salt=b"salt",
        kdf_algorithm="argon2id",
        kdf_iterations=3,
        kdf_memory=64,
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)

    assert user.user_id is not None
    assert user.email == "test@example.com"


def test_create_user_endpoint_creates_user(client, db_session):
    """POST /api/users creates a user with the new auth_key-based schema."""
    response = client.post("/api/users", json=VALID_PAYLOAD)

    assert response.status_code == 200
    body = response.json()
    assert body["email"] == VALID_PAYLOAD["email"]
    assert body["name"] == VALID_PAYLOAD["name"]
    assert body["user_id"] is not None
    assert "created_at" in body

    # Confirm user is in the DB and verifier is a proper Argon2id hash
    user = db_session.query(User).filter_by(email=VALID_PAYLOAD["email"]).one()
    assert user.name == VALID_PAYLOAD["name"]
    verifier_str = user.password_verifier.decode("utf-8")
    assert verifier_str.startswith("$argon2id$"), "Verifier should be an Argon2id hash"


def test_create_user_endpoint_rejects_duplicate_email(client):
    """POST /api/users returns 409 on duplicate email."""
    dupe_payload = {**VALID_PAYLOAD, "email": "dupe@example.com"}

    first = client.post("/api/users", json=dupe_payload)
    assert first.status_code == 200

    second = client.post("/api/users", json=dupe_payload)
    assert second.status_code == 409