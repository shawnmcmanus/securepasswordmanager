from fastapi import Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.user import User


def get_current_user(db: Session = Depends(get_db)) -> User:
    """
    TEMPORARY: Later this will validate a sessioin/JWT and fetch the real user.
    """

    user = db.query(User).first()

    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")

    return user
