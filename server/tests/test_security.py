"""
test_security.py
----------------
Unit tests for the _verify_auth_key and _needs_rehash helpers in auth.py.
These tests do NOT touch the DB or the HTTP layer — pure function testing.
"""

import pytest
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError

from app.routers.auth import _verify_auth_key, _needs_rehash  # adjust import path as needed

ph = PasswordHasher(time_cost=3, memory_cost=65536, parallelism=4)


# -------------------------------------------------------------------
# _verify_auth_key
# -------------------------------------------------------------------
class TestVerifyAuthKey:
    def test_correct_auth_key_returns_true(self):
        """A correct auth_key should verify successfully."""
        auth_key = "correct-auth-key"
        stored = ph.hash(auth_key).encode("utf-8")
        assert _verify_auth_key(stored, auth_key) is True

    def test_wrong_auth_key_returns_false(self):
        """A wrong auth_key should fail verification."""
        stored = ph.hash("correct-auth-key").encode("utf-8")
        assert _verify_auth_key(stored, "wrong-auth-key") is False

    def test_empty_auth_key_returns_false(self):
        """An empty string auth_key should not verify against a real hash."""
        stored = ph.hash("some-auth-key").encode("utf-8")
        assert _verify_auth_key(stored, "") is False

    def test_malformed_verifier_returns_false(self):
        """A corrupt or non-Argon2 verifier should not crash — just return False."""
        assert _verify_auth_key(b"not-a-valid-hash", "any-key") is False

    def test_empty_verifier_returns_false(self):
        """An empty verifier should not crash."""
        assert _verify_auth_key(b"", "any-key") is False

    def test_auth_key_is_case_sensitive(self):
        """Auth keys must match exactly — case matters."""
        stored = ph.hash("MyAuthKey").encode("utf-8")
        assert _verify_auth_key(stored, "myauthkey") is False

    def test_different_auth_keys_produce_different_hashes(self):
        """Two different auth keys should never produce the same hash."""
        hash1 = ph.hash("key-one")
        hash2 = ph.hash("key-two")
        assert hash1 != hash2


# -------------------------------------------------------------------
# _needs_rehash
# -------------------------------------------------------------------
class TestNeedsRehash:
    def test_fresh_hash_does_not_need_rehash(self):
        """A hash created with current parameters should not need rehashing."""
        stored = ph.hash("some-key").encode("utf-8")
        assert _needs_rehash(stored) is False

    def test_weak_hash_needs_rehash(self):
        """A hash created with weaker parameters should flag for rehash."""
        weak_ph = PasswordHasher(time_cost=1, memory_cost=8, parallelism=1)
        weak_hash = weak_ph.hash("some-key").encode("utf-8")
        assert _needs_rehash(weak_hash) is True

    def test_malformed_verifier_does_not_crash(self):
        """A corrupt verifier should return False, not raise."""
        assert _needs_rehash(b"not-a-valid-hash") is False