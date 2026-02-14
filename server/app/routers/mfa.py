import pyotp
from fastapi import HTTPException, Depends, Request, APIRouter, Response
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError
from app.core.database import get_db
from app.core import tokens
from app.models.refresh_token import RefreshToken
from app.models.user import User
from pydantic import BaseModel
from datetime import datetime, timedelta

router = APIRouter()


class UserOtpInput(BaseModel):
    user_id: int
    otp: str


# generates uri for qr code / mfa setup
@router.get("/mfa")
def get_uri(user_id: int, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.user_id == user_id).first()

    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if user.mfa_setup:
        return {"mfa_setup": True}

    if not user.mfa_secret_key:
        # may need to change this later  .encode('utf-8')
        user.mfa_secret_key = pyotp.random_base32().encode('utf-8')
        db.commit()
        db.refresh(user)

    uri = pyotp.totp.TOTP(user.mfa_secret_key).provisioning_uri(
        name=user.email, issuer_name="Secure Password Manager")

    return {"mfa_setup": False, "uri": uri}


# verifies otp passed from user
@router.post("/mfa")
def verify_totp(payload: UserOtpInput, response: Response, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.user_id == payload.user_id).first()

    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if user.mfa_setup:
        raise HTTPException(status_code=400, detail="MFA already set up")

    if not user.mfa_secret_key:
        raise HTTPException(status_code=401, detail="MFA not initialized")

    totp = pyotp.TOTP(user.mfa_secret_key)

    if not totp.verify(payload.otp, valid_window=1):
        raise HTTPException(status_code=401, detail="OTP not valid")

    user.mfa_setup = True
    user.mfa_enabled = True
    db.commit()
    db.refresh(user)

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
    except SQLAlchemyError as e:
        db.rollback()
        print("LOGIN MFA ERROR:", e)
        raise HTTPException(status_code=500, detail="Registration failed. Please try again.")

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
