import pyotp
from fastapi import HTTPException, Depends, Request, APIRouter
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core import tokens
from app.models.user import User
from pydantic import BaseModel

router = APIRouter()


class UserOtpInput(BaseModel):
    otp: str


def get_user(
        request: Request, db: Session = Depends(get_db)
):
    header = request.headers.get("Authorization")

    if not header or not header.startswith("Bearer "):
        raise HTTPException(status_code=401,
                            detail="Missing or invalid auth header")

    token = header.split()[1]

    try:
        payload = tokens.verify_access_token(token)
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

    user_id = int(payload["sub"])
    user = db.query(User).filter(User.user_id == user_id).first()

    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    return user


# generates uri for qr code / mfa setup
@router.get("/mfa")
def get_uri(user: User = Depends(get_user), db: Session = Depends(get_db)):

    if user.mfa_setup:
        return {"mfa_setup": True}

    if not user.mfa_secret_key:
        user.mfa_secret_key = pyotp.random_base32()
        db.commit()
        db.refresh(user)

    uri = pyotp.totp.TOTP(user.mfa_secret_key).provisioning_uri(
        name=user.email, issuer_name="Secure Password Manager")

    return {"mfa_setup": False, "uri": uri}

    if user.mfa_setup:
        return {"mfa_setup": True}

# verifies otp passed from user
@router.post("/mfa")
def verify_totp(payload: UserOtpInput, user: User = Depends(get_user),
                db: Session = Depends(get_db)):

    if user.mfa_setup:
        return HTTPException(status_code=400, detail="MFA already set up")

    if not user.mfa_secret_key:
        raise HTTPException(status_code=401, detail="MFA not initialized")

    totp = pyotp.TOTP(user.mfa_secret_key)

    if totp.verify(payload.otp):
        user.mfa_setup = True
        user.mfa_enabled = True
        db.commit()
        db.refresh(user)
        return {"message": "MFA enabled successfully"}
    else:
        raise HTTPException(status_code=401, detail="OTP not valid")
