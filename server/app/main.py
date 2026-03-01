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
import base64
import secrets
from argon2 import PasswordHasher
from app.routers import mfa

app = FastAPI()

origins = os.getenv("CORS_ORIGINS", "").split(",")

ph = PasswordHasher(time_cost=3, memory_cost=65536, parallelism=4)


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
    auth_key: str           # Client-derived auth_key from KDF — never the raw password
    password_salt: str      # Base64-encoded salt generated client-side
    kdf_algorithm: str      # e.g. "argon2id"
    kdf_iterations: int     # e.g. 3
    kdf_memory: int         # e.g. 65536
    kdf_parallelism: int    # e.g. 4


@app.post("/api/users")
def create_users(payload: UserCreate, db: Session = Depends(get_db)):
    # Server-side Argon2id hash of the client-derived auth_key.
    # This is the second hashing layer — the client already ran KDF
    # to derive the auth_key; we hash it again before storing so the
    # DB never holds anything directly usable to authenticate.
    server_verifier = ph.hash(payload.auth_key).encode("utf-8")

    # Decode the base64 salt the client generated back to bytes for LargeBinary storage
    try:
        salt_bytes = base64.b64decode(payload.password_salt)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid password_salt encoding — must be base64.")

    user = User(
        name=payload.name,
        email=payload.email,
        password_verifier=server_verifier,
        password_salt=salt_bytes,
        kdf_algorithm=payload.kdf_algorithm,
        kdf_iterations=payload.kdf_iterations,
        kdf_memory=payload.kdf_memory,
        kdf_parallelism=payload.kdf_parallelism,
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
