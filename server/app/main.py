from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi import Depends
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from sqlalchemy import text
from app.core.database import get_db
from .routers import auth

from pydantic import BaseModel
from app.models.user import User

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:5175"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api")


@app.get("/health")
def health_check():
    return {"status": "ok"}


@app.get("/health/db")
def db_health(db: Session = Depends(get_db)):
    db.execute(text("SELECT 1"))
    return {"database": "connected"}


class UserCreate(BaseModel):
    email: str
    name: str
    password: str


@app.post("/api/users")
def create_users(payload: UserCreate, db: Session = Depends(get_db)):
    # TODO: replace placeholders with real KDF later
    verifier = payload.password.encode("utf-8")  # this just stores the client-hashed password for now
    salt = b""
    kdf_iterations = 0
class UserCreate(BaseModel):
    email: str
    name: str
    password: str

@app.post("/api/users")
def create_users(payload: UserCreate, db: Session = Depends(get_db)):
    # TODO: replace placeholders with real KDF later
    verifier = payload.password.encode("utf-8") # this just stores the client-hashed password for now
    salt = b"" 
    kdf_iterations = 0  
    kdf_memory = 5

    user = User(
            name=payload.name,
            email=payload.email,
            password_verifier=verifier,
            password_salt=salt,
            kdf_algorithm="argon2id",
            kdf_iterations=kdf_iterations,
            kdf_memory=kdf_memory,
        )

    try:
        db.add(user)
        db.commit()
        db.refresh(user)
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Email already exists")

    return {
        "user_id": user.user_id,
        "email": user.email,
        "name": user.name,
        "created_at": user.created_at,
    }
