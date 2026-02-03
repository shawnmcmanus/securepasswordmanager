import os
import jwt
import secrets
import hmac, hashlib
from datetime import datetime, timedelta
from dotenv import load_dotenv

load_dotenv()

JWT_SECRET = os.getenv("JWT_SECRET")
ACCESS_TTL_MINUTES = int(os.getenv("ACCESS_TTL_MINUTES"))
REFRESH_TTL_DAYS = int(os.getenv("REFRESH_TTL_DAYS"))
REFRESH_TOKEN_SECRET = os.getenv("SECRET_KEY")

def create_access_token(user_id, expires_in_minutes=ACCESS_TTL_MINUTES):
    now = datetime.utcnow()
    payload = {
        "sub": str(user_id),
        "iat": now,
        "exp": now + timedelta(minutes=expires_in_minutes)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm="HS256")

def verify_access_token(token):
    return jwt.decode(token, JWT_SECRET, algorithms=["HS256"])

def generate_refresh_token():
    return secrets.token_urlsafe(32)

def hash_refresh_token(refresh_token):
    return hmac.new(REFRESH_TOKEN_SECRET.encode("utf-8"),
                    refresh_token.encode("utf-8"),
                    hashlib.sha256).digest()

def verify_refresh_token(refresh_token, stored_hash):
    computed = hmac.new(REFRESH_TOKEN_SECRET.encode("utf-8"),
                        refresh_token.encode("utf-8"),
                        hashlib.sha256).digest()
    return hmac.compare_digest(computed, stored_hash)