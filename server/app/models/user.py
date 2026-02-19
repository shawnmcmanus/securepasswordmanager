from sqlalchemy import Column, Integer, String, Text, LargeBinary, Boolean, DateTime
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.core.database import Base


class User(Base):
    __tablename__ = "users"

    user_id = Column(Integer, primary_key=True)
    name = Column(String(255))
    email = Column(Text, unique=True, nullable=False)
    password_verifier = Column(LargeBinary, nullable=False)
    password_salt = Column(LargeBinary, nullable=False)
    kdf_algorithm = Column(Text, nullable=False)
    kdf_iterations = Column(Integer, nullable=False)
    kdf_memory = Column(Integer)
    kdf_parallelism = Column(Integer)
    mfa_enabled = Column(Boolean, nullable=False, default=False)
    mfa_setup = Column(Boolean, nullable=False, default=False)
    mfa_secret_key = Column(LargeBinary)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())

    vault_items = relationship(
        "VaultItem",
        back_populates="user",
        cascade="all, delete-orphan"
    )
