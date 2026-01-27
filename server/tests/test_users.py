from app.models.user import User


def test_create_user_persists(db_session):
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
    payload = {"email": "bob@example.com", "name": "Bob", "password": "example"}

    response = client.post("/api/users", json=payload)

    assert response.status_code == 200
    body = response.json()
    assert body["email"] == payload["email"]
    assert body["name"] == payload["name"]
    assert body["user_id"] is not None
    assert "created_at" in body

    user = db_session.query(User).filter_by(email=payload["email"]).one()
    assert user.name == payload["name"]


def test_create_user_endpoint_rejects_duplicate_email(client):
    payload = {"email": "dupe@example.com", "name": "Dupe", "password": "hashed"}

    first = client.post("/api/users", json=payload)
    assert first.status_code == 200

    second = client.post("/api/users", json=payload)
    assert second.status_code == 409
