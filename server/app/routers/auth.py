from fastapi import HTTPException
from fastapi import Depends
from sqlalchemy.orm import Session
from app.core.database import get_db
from pydantic import BaseModel, EmailStr
from app.models.user import User
from fastapi import APIRouter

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
def login(user: UserLogIn, db: Session = Depends(get_db)):
    db_user = db.query(User).filter(User.email == user.email).first()

    if not db_user:
        raise HTTPException(status_code=401, detail="Invalid email or password")

    if db_user.password_verifier != user.password.encode("utf-8"):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    return {"message": "login successful"}


@router.post("/logout")
def logout():
    return {"message": "logout successful"}
