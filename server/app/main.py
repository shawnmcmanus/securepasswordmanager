from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi import Depends
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from sqlalchemy import text
from app.core.database import get_db, Base, engine
from .routers import auth, vault_items, mfa
from pydantic import BaseModel
from app.models.user import User
import os

app = FastAPI()

origins = os.getenv("CORS_ORIGINS", "").split(",")


@app.get("/health")
def health():
    return {"status": "ok"}


# Can either be kept or deleted and imported from a separate
# 'create_tables' file
Base.metadata.create_all(bind=engine)


app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api")
app.include_router(mfa.router, prefix="/api")
app.include_router(vault_items.router, prefix="/api")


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
    kdf_memory = 5
    kdf_parallelism = 1

    user = User(
            name=payload.name,
            email=payload.email,
            password_verifier=verifier,
            password_salt=salt,
            kdf_algorithm="argon2id",
            kdf_iterations=kdf_iterations,
            kdf_memory=kdf_memory,
            kdf_parallelism=kdf_parallelism,
            mfa_enabled=False,
            mfa_setup=False,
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
