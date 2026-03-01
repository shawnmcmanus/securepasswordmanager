from fastapi import Depends, HTTPException, Request
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core import tokens
from app.models.user import User


def get_user_by_id(user_id: int, db: Session) -> User:
    user = db.query(User).filter(User.user_id == user_id).first()
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user


def get_current_user(request: Request, db: Session = Depends(get_db)) -> User:
    header = request.headers.get("Authorization")
    if not header or not header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid auth header")

    access_token = header.split()[1]
    try:
        payload = tokens.verify_access_token(access_token)
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    user_id = int(payload["sub"])

    return get_user_by_id(user_id, db)
