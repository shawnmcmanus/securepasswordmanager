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
import base64
import pyotp

router = APIRouter(
    prefix="/auth"
)


class UserLogIn(BaseModel):
    email: EmailStr
    password_verifier: str

    model_config = {
        "json_schema_extra": {
            "examples": [
                {
                    "email": "janedoe123@gmail.com",
                    "password_verifier": "ThisIsAllATest537!"
                }
            ]
        }
    }


class MfaLoginInput(BaseModel):
    user_id: int
    otp: str


@router.post("/login")
def login(user: UserLogIn, response: Response, db: Session = Depends(get_db)):
    db_user = db.query(User).filter(User.email == user.email).first()

    if not db_user:
        raise HTTPException(status_code=401, detail="Invalid email or password")

    if db_user.password_verifier != user.password_verifier.encode("utf-8"):
        raise HTTPException(status_code=401, detail="Invalid email or password")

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


@router.get("/me")
def me(request: Request, db: Session = Depends(get_db)):
    header = request.headers.get("Authorization")
    if not header or not header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid auth header")

    access_token = header.split()[1]
    payload = tokens.verify_access_token(access_token)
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


@router.get("/search")
def search_user(email: str, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == email).first()

    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    return {
        "password_salt": base64.b64encode(user.password_salt).decode("utf-8"),
        "kdf_iterations": user.kdf_iterations,
        "kdf_memory": user.kdf_memory,
        "kdf_parallelism": user.kdf_parallelism,
    }
