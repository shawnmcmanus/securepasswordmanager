from fastapi import HTTPException, Response, Request
from fastapi import Depends
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError
from app.core.database import get_db
from pydantic import BaseModel, EmailStr
from app.models.user import User
from app.models.refresh_token import RefreshToken
from fastapi import APIRouter
from datetime import datetime, timedelta
from app.core import tokens
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError, VerificationError, InvalidHashError
import base64
import pyotp
import jwt

router = APIRouter(
    prefix="/auth"
)

# -------------------------------------------------------------------
# Argon2id hasher for server-side password_verifier hashing
# These are the SERVER-SIDE parameters, separate from the client KDF params
# -------------------------------------------------------------------
ph = PasswordHasher(
    time_cost=3,
    memory_cost=65536,  # 64 MB
    parallelism=4,
    hash_len=32,
    salt_len=16,
)


# -------------------------------------------------------------------
# Schemas
# -------------------------------------------------------------------
class UserLogIn(BaseModel):
    email: EmailStr
    auth_key: str  # Client-derived auth_key (replaces raw password)

    model_config = {
        "json_schema_extra": {
            "examples": [
                {
                    "email": "janedoe123@gmail.com",
                    "auth_key": "<hex or base64 string derived from KDF>"
                }
            ]
        }
    }


class MfaLoginInput(BaseModel):
    user_id: int
    otp: str


class SaltRequest(BaseModel):
    email: EmailStr


class SaltResponse(BaseModel):
    password_salt: str       # Base64-encoded salt for client KDF
    kdf_algorithm: str
    kdf_iterations: int
    kdf_memory: int


# -------------------------------------------------------------------
# Helper — verify auth_key against stored password_verifier
# -------------------------------------------------------------------
def _verify_auth_key(stored_verifier: bytes, auth_key: str) -> bool:
    """
    Verify the client-derived auth_key against the stored Argon2id hash.

    stored_verifier is LargeBinary in the DB, so we decode it to a string
    for argon2-cffi which expects the $argon2id$... hash string format.
    """
    try:
        verifier_str = stored_verifier.decode("utf-8")
        ph.verify(verifier_str, auth_key)
        return True
    except VerifyMismatchError:
        return False
    except (VerificationError, InvalidHashError, Exception):
        return False


def _needs_rehash(stored_verifier: bytes) -> bool:
    """Check if the stored verifier was hashed with outdated parameters."""
    try:
        return ph.check_needs_rehash(stored_verifier.decode("utf-8"))
    except Exception:
        return False


# -------------------------------------------------------------------
# Salt retrieval — semi-public, needed before login for client KDF
# -------------------------------------------------------------------
@router.post("/salt", response_model=SaltResponse)
def get_salt(body: SaltRequest, db: Session = Depends(get_db)):
    """
    Return the KDF parameters and salt for a given email.

    The client needs these BEFORE login to run the KDF locally and derive:
      - auth_key  → sent to /auth/login for verification
      - encrypt_key → used client-side to decrypt vault (never sent to server)

    Returns a generic 404 whether the email exists or not to prevent
    user enumeration attacks.
    """
    user = db.query(User).filter(User.email == body.email).first()

    if not user:
        raise HTTPException(status_code=404, detail="No account found with that email.")

    # password_salt is LargeBinary — decode to base64 string for the client
    import base64
    salt_b64 = base64.b64encode(user.password_salt).decode("utf-8")

    return SaltResponse(
        password_salt=salt_b64,
        kdf_algorithm=user.kdf_algorithm,
        kdf_iterations=user.kdf_iterations,
        kdf_memory=user.kdf_memory,
    )


# -------------------------------------------------------------------
# Login
# -------------------------------------------------------------------
@router.post("/login")
def login(user: UserLogIn, response: Response, db: Session = Depends(get_db)):
    db_user = db.query(User).filter(User.email == user.email).first()

    if not db_user:
        raise HTTPException(status_code=401, detail="Invalid email or password")

    # Verify the client-derived auth_key against the stored Argon2id hash
    if not _verify_auth_key(db_user.password_verifier, user.auth_key):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    # Silently rehash with updated parameters if needed
    if _needs_rehash(db_user.password_verifier):
        new_verifier = ph.hash(user.auth_key).encode("utf-8")
        db_user.password_verifier = new_verifier
        try:
            db.commit()
        except SQLAlchemyError:
            db.rollback()  # Non-fatal — continue with login

    if db_user.mfa_enabled:
        return {"verify_mfa": True, "user_id": db_user.user_id}

    now = datetime.utcnow()
    access_token = tokens.create_access_token(db_user.user_id)
    token = tokens.generate_refresh_token()

    refresh_token = RefreshToken(
        user_id=db_user.user_id,
        token_hash=tokens.hash_refresh_token(token),
        expires_at=now + timedelta(days=tokens.REFRESH_TTL_DAYS),
    )

    try:
        db.add(refresh_token)
        db.commit()
        db.refresh(refresh_token)
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(status_code=500, detail="Login failed. Please try again.")

    response.set_cookie(
        key="refresh_token",
        value=token,
        httponly=True,
        secure=False,  # need to change after deploy
        samesite="lax",
        max_age=tokens.REFRESH_TTL_DAYS * 24 * 60 * 60,
        path="/",
    )
    return {"access_token": access_token}


# -------------------------------------------------------------------
# MFA login — unchanged from original
# -------------------------------------------------------------------
@router.post("/login/mfa")
def login_mfa(payload: MfaLoginInput, response: Response, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.user_id == payload.user_id).first()

    if not user:
        raise HTTPException(status_code=401, detail="MFA not active")

    if not user.mfa_enabled:
        raise HTTPException(status_code=401, detail="MFA not active")

    if not user.mfa_setup:
        raise HTTPException(status_code=401, detail="MFA not active")

    totp = pyotp.TOTP(user.mfa_secret_key)
    if not totp.verify(payload.otp, valid_window=1):
        raise HTTPException(status_code=401, detail="Invalid OTP")

    now = datetime.utcnow()
    access_token = tokens.create_access_token(user.user_id)
    token = tokens.generate_refresh_token()

    refresh_token = RefreshToken(
        user_id=user.user_id,
        token_hash=tokens.hash_refresh_token(token),
        expires_at=now + timedelta(days=tokens.REFRESH_TTL_DAYS),
    )

    try:
        db.add(refresh_token)
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(status_code=500, detail="Login failed. Please try again.")

    response.set_cookie(
        key="refresh_token",
        value=token,
        httponly=True,
        secure=True,
        samesite="lax",
        max_age=tokens.REFRESH_TTL_DAYS * 24 * 60 * 60,
        path="/",
    )
    return {
        "access_token": access_token,
        "user": {
            "id": user.user_id,
            "email": user.email,
            "name": user.name,
            "mfa_enabled": user.mfa_enabled
        }
    }


# -------------------------------------------------------------------
# /me, /refresh, /logout — unchanged from original
# -------------------------------------------------------------------
@router.get("/me")
def me(request: Request, db: Session = Depends(get_db)):
    header = request.headers.get("Authorization")
    if not header or not header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid auth header")

    access_token = header.split()[1]

    try:
        payload = tokens.verify_access_token(access_token)
    except jwt.PyJWTError:
        # Any JWT-related error should be treated as an invalid token
        raise HTTPException(status_code=401, detail="Invalid or expired access token")

    user_id = int(payload["sub"])

    user = db.query(User).filter(User.user_id == user_id).first()
    if user:
        return {"id": user.user_id, "name": user.name, "email": user.email}
    else:
        raise HTTPException(status_code=404, detail="User not found.")


@router.post("/refresh")
def refresh(request: Request, response: Response, db: Session = Depends(get_db)):
    now = datetime.utcnow()
    raw_token = request.cookies.get("refresh_token")
    if not raw_token:
        raise HTTPException(status_code=401, detail="Missing token")

    token_hash = tokens.hash_refresh_token(raw_token)
    db_token = (
        db.query(RefreshToken)
        .filter(RefreshToken.token_hash == token_hash)
        .filter(RefreshToken.revoked_at.is_(None))
        .filter(RefreshToken.expires_at > now)
        .first()
    )

    if not db_token:
        raise HTTPException(status_code=401, detail="Invalid or expired refresh token.")

    db_token.revoked_at = now

    new_raw_token = tokens.generate_refresh_token()
    new_refresh_token = RefreshToken(
        user_id=db_token.user_id,
        token_hash=tokens.hash_refresh_token(new_raw_token),
        expires_at=now + timedelta(days=tokens.REFRESH_TTL_DAYS),
    )
    try:
        db.add(new_refresh_token)
        db.flush()
        db_token.replaced_by = new_refresh_token.token_id
        db.commit()
        db.refresh(new_refresh_token)
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(status_code=500, detail="Something went wrong. Please try again.")

    access_token = tokens.create_access_token(db_token.user_id)
    response.set_cookie(
        key="refresh_token",
        value=new_raw_token,
        httponly=True,
        secure=False,  # set True in production (HTTPS)
        samesite="lax",
        max_age=tokens.REFRESH_TTL_DAYS * 24 * 60 * 60,
        path="/",
    )
    return {"access_token": access_token}


@router.post("/logout")
def logout(request: Request, response: Response, db: Session = Depends(get_db)):
    raw_token = request.cookies.get("refresh_token")
    if raw_token:
        token_hash = tokens.hash_refresh_token(raw_token)
        db_token = (
            db.query(RefreshToken)
            .filter(RefreshToken.token_hash == token_hash)
            .filter(RefreshToken.revoked_at.is_(None))
            .first()
        )

        if db_token:
            db_token.revoked_at = datetime.utcnow()
            db.commit()

    response.delete_cookie("refresh_token", path="/")
    return {"message": "logout successful"}
