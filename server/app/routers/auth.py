from fastapi import APIRouter
from pydantic import BaseModel, EmailStr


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


class UserLogInResponse(BaseModel):
    email: EmailStr


@router.post("/login",
             response_model=UserLogInResponse)
def login(user: UserLogIn):
    return {"message": "successful login", "email": user.email}


@router.post("/logout")
def logout():
    return {"message": "logged out"}
