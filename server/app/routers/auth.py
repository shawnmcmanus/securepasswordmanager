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

router = APIRouter(
    prefix="/auth"
)


class UserLogIn(BaseModel):
    email: EmailStr
    password: str

    model_config = {
        "json_schema_extra": {
            "examples": [
                {
                    "email": "janedoe123@gmail.com",
                    "password": "ThisIsAllATest537!"
                }
            ]
        }
    }


@router.post("/login")
def login(user: UserLogIn, response: Response, db: Session = Depends(get_db)):
    db_user = db.query(User).filter(User.email == user.email).first()

    if not db_user:
        raise HTTPException(status_code=401, detail="Invalid email or password")

    if db_user.password_verifier != user.password.encode("utf-8"):
        raise HTTPException(status_code=401, detail="Invalid email or password")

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
        secure=False, # need to change after deploy
        samesite="lax",
        max_age=tokens.REFRESH_TTL_DAYS * 24 * 60 * 60,
        path="/",
    )
    return {"access_token": access_token}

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
        return {"id": user.user_id, "name":user.name, "email":user.email}
    else:
        raise HTTPException(status_code=404, detail="User not found.")


@router.post("/logout")
def logout(request: Request, response: Response, db: Session = Depends(get_db)):
    raw_token = request.cookies.get("refresh_token")
    if raw_token:
        token_hash = tokens.hash_refresh_token(raw_token)
        db_token = (
            db.query(RefreshToken)
            .filter(RefreshToken.token_hash == token_hash)
            .first()
        )
        if db_token:
            db_token.revoked_at = datetime.utcnow()
            db.commit()

    response.delete_cookie("refresh_token", path="/")
    return {"message": "logout successful"}