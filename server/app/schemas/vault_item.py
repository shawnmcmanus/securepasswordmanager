from pydantic import BaseModel
from datetime import datetime


class VaultItemCreate(BaseModel):
    encrypted_data: bytes
    iv: bytes
    auth_tag: bytes


class VaultItemUpdate(BaseModel):
    encrypted_data: bytes | None = None
    iv: bytes | None = None
    auth_tag: bytes | None = None


class VaultItemOut(BaseModel):
    vault_item_id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
