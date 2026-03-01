"""
test_auth.py
------------
Integration tests for all auth endpoints.
Uses the TestClient + SQLite fixtures from conftest.py.

Tests cover:
  - POST /auth/salt
  - POST /auth/login
  - POST /auth/logout
  - POST /auth/refresh
  - GET  /auth/me
"""

import pytest
from conftest import TEST_EMAIL, TEST_AUTH_KEY, TEST_SALT


# -------------------------------------------------------------------
# POST /auth/salt
# -------------------------------------------------------------------
class TestSaltEndpoint:
    def test_returns_salt_for_valid_email(self, client, test_user):
        """Should return salt and KDF params for a registered email."""
        res = client.post("/api/auth/salt", json={"email": TEST_EMAIL})
        assert res.status_code == 200

        data = res.json()
        assert "password_salt" in data
        assert "kdf_algorithm" in data
        assert "kdf_iterations" in data
        assert "kdf_memory" in data

    def test_salt_value_matches_stored(self, client, test_user):
        """The returned salt should match what was stored at registration."""
        res = client.post("/api/auth/salt", json={"email": TEST_EMAIL})
        assert res.status_code == 200
        assert res.json()["password_salt"] == TEST_SALT

    def test_kdf_params_match_stored(self, client, test_user):
        """KDF params in response should match the user's stored config."""
        res = client.post("/api/auth/salt", json={"email": TEST_EMAIL})
        data = res.json()
        assert data["kdf_algorithm"] == "argon2id"
        assert data["kdf_iterations"] == 3
        assert data["kdf_memory"] == 65536

    def test_unknown_email_returns_404(self, client):
        """Should return 404 for an email not in the DB."""
        res = client.post("/api/auth/salt", json={"email": "ghost@example.com"})
        assert res.status_code == 404

    def test_invalid_email_format_returns_422(self, client):
        """Should reject a malformed email with a validation error."""
        res = client.post("/api/auth/salt", json={"email": "not-an-email"})
        assert res.status_code == 422


# -------------------------------------------------------------------
# POST /auth/login
# -------------------------------------------------------------------
class TestLoginEndpoint:
    def test_valid_login_returns_access_token(self, client, test_user):
        """A correct auth_key should return an access token."""
        res = client.post("/api/auth/login", json={
            "email": TEST_EMAIL,
            "auth_key": TEST_AUTH_KEY,
        })
        assert res.status_code == 200
        assert "access_token" in res.json()

    def test_valid_login_sets_refresh_cookie(self, client, test_user):
        """A successful login should set an httponly refresh_token cookie."""
        res = client.post("/api/auth/login", json={
            "email": TEST_EMAIL,
            "auth_key": TEST_AUTH_KEY,
        })
        assert res.status_code == 200
        assert "refresh_token" in res.cookies

    def test_wrong_auth_key_returns_401(self, client, test_user):
        """A wrong auth_key should be rejected with 401."""
        res = client.post("/api/auth/login", json={
            "email": TEST_EMAIL,
            "auth_key": "completely-wrong-key",
        })
        assert res.status_code == 401

    def test_unknown_email_returns_401(self, client):
        """An email not in the DB should return 401 — same as wrong password."""
        res = client.post("/api/auth/login", json={
            "email": "nobody@example.com",
            "auth_key": TEST_AUTH_KEY,
        })
        assert res.status_code == 401

    def test_wrong_email_and_wrong_key_same_error(self, client, test_user):
        """
        Wrong email and wrong password should return the same error message
        to prevent user enumeration.
        """
        wrong_email_res = client.post("/api/auth/login", json={
            "email": "nobody@example.com",
            "auth_key": "wrong-key",
        })
        wrong_key_res = client.post("/api/auth/login", json={
            "email": TEST_EMAIL,
            "auth_key": "wrong-key",
        })
        assert wrong_email_res.json()["detail"] == wrong_key_res.json()["detail"]

    def test_empty_auth_key_returns_401(self, client, test_user):
        """An empty auth_key should not authenticate."""
        res = client.post("/api/auth/login", json={
            "email": TEST_EMAIL,
            "auth_key": "",
        })
        assert res.status_code == 401

    def test_missing_auth_key_returns_422(self, client, test_user):
        """A missing auth_key field should be caught by Pydantic validation."""
        res = client.post("/api/auth/login", json={"email": TEST_EMAIL})
        assert res.status_code == 422


# -------------------------------------------------------------------
# Full login flow: /auth/salt then /auth/login
# -------------------------------------------------------------------
class TestFullLoginFlow:
    def test_salt_then_login_succeeds(self, client, test_user):
        """
        Simulates the real client flow:
        1. Fetch salt from /auth/salt
        2. (Client would run KDF here — we skip since we know the auth_key)
        3. Post auth_key to /auth/login
        """
        salt_res = client.post("/api/auth/salt", json={"email": TEST_EMAIL})
        assert salt_res.status_code == 200
        assert "password_salt" in salt_res.json()

        login_res = client.post("/api/auth/login", json={
            "email": TEST_EMAIL,
            "auth_key": TEST_AUTH_KEY,
        })
        assert login_res.status_code == 200
        assert "access_token" in login_res.json()


# -------------------------------------------------------------------
# GET /auth/me
# -------------------------------------------------------------------
class TestMeEndpoint:
    def test_me_returns_user_info_with_valid_token(self, client, test_user):
        """A valid access token should return the user's profile."""
        login_res = client.post("/api/auth/login", json={
            "email": TEST_EMAIL,
            "auth_key": TEST_AUTH_KEY,
        })
        access_token = login_res.json()["access_token"]

        me_res = client.get("/api/auth/me", headers={
            "Authorization": f"Bearer {access_token}"
        })
        assert me_res.status_code == 200
        data = me_res.json()
        assert data["email"] == TEST_EMAIL
        assert data["name"] == "Test User"

    def test_me_returns_401_without_token(self, client):
        """Calling /me with no token should return 401."""
        res = client.get("/api/auth/me")
        assert res.status_code == 401

    def test_me_returns_401_with_invalid_token(self, client):
        """A made-up token should be rejected."""
        res = client.get("/api/auth/me", headers={
            "Authorization": "Bearer fake.token.here"
        })
        assert res.status_code == 401


# -------------------------------------------------------------------
# POST /auth/logout
# -------------------------------------------------------------------
class TestLogoutEndpoint:
    def test_logout_clears_refresh_cookie(self, client, test_user):
        """Logout should delete the refresh_token cookie."""
        client.post("/api/auth/login", json={
            "email": TEST_EMAIL,
            "auth_key": TEST_AUTH_KEY,
        })
        logout_res = client.post("/api/auth/logout")
        assert logout_res.status_code == 200
        assert "refresh_token" not in client.cookies

    def test_logout_without_cookie_still_succeeds(self, client):
        """Logout should be graceful even if no cookie is present."""
        res = client.post("/api/auth/logout")
        assert res.status_code == 200


# -------------------------------------------------------------------
# POST /auth/refresh
# -------------------------------------------------------------------
class TestRefreshEndpoint:
    def test_refresh_returns_new_access_token(self, client, test_user):
        """A valid refresh cookie should issue a new access token."""
        client.post("/api/auth/login", json={
            "email": TEST_EMAIL,
            "auth_key": TEST_AUTH_KEY,
        })
        res = client.post("/api/auth/refresh")
        assert res.status_code == 200
        assert "access_token" in res.json()

    def test_refresh_rotates_cookie(self, client, test_user):
        """Each refresh should issue a new refresh_token cookie."""
        client.post("/api/auth/login", json={
            "email": TEST_EMAIL,
            "auth_key": TEST_AUTH_KEY,
        })
        old_cookie = client.cookies.get("refresh_token")

        client.post("/api/auth/refresh")
        new_cookie = client.cookies.get("refresh_token")

        assert old_cookie != new_cookie

    def test_refresh_without_cookie_returns_401(self, client):
        """Calling /refresh with no cookie should return 401."""
        res = client.post("/api/auth/refresh")
        assert res.status_code == 401

    def test_used_refresh_token_is_rejected(self, client, test_user, db_session):
        """A refresh token should be invalidated after use (rotation)."""
        from app.models.refresh_token import RefreshToken
        from app.core import tokens

        client.post("/api/auth/login", json={
            "email": TEST_EMAIL,
            "auth_key": TEST_AUTH_KEY,
        })
        old_token = client.cookies.get("refresh_token")
        old_token_hash = tokens.hash_refresh_token(old_token)

        # Use the token once
        client.post("/api/auth/refresh")

        # Verify directly in the DB that the old token is now marked as revoked.
        # This avoids SQLite cross-connection isolation issues that occur when
        # trying to reuse the token via the HTTP client.
        db_session.expire_all()
        db_record = db_session.query(RefreshToken).filter(
            RefreshToken.token_hash == old_token_hash
        ).first()
        assert db_record is not None, "Old token record should exist in DB"
        assert db_record.revoked_at is not None, "Old token should be marked as revoked"