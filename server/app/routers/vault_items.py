from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.auth.dependencies import get_current_user
from app.models.vault_item import VaultItem
from app.schemas.vault_item import (
    VaultItemCreate,
    VaultItemUpdate,
    VaultItemOut
)

router = APIRouter(
    prefix="/vault",
    tags=["Vault"]
)


@router.post("/", response_model=VaultItemOut, status_code=201)
def create_vault_item(
    payload: VaultItemCreate,
    db: Session = Depends(get_db),
    user=Depends(get_current_user)
):
    item = VaultItem(
        user_id=user.user_id,
        encrypted_data=payload.encrypted_data,
        iv=payload.iv,
        auth_tag=payload.auth_tag
    )

    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@router.get("/", response_model=list[VaultItemOut])
def list_vault_items(
    db: Session = Depends(get_db),
    user=Depends(get_current_user)
):
    return db.query(VaultItem).filter(
        VaultItem.user_id == user.user_id
    ).all()


@router.get("/{vault_item_id}")
def get_vault_item(
    vault_item_id: int,
    db: Session = Depends(get_db),
    user=Depends(get_current_user)
):
    item = db.query(VaultItem).filter(
        VaultItem.vault_item_id == vault_item_id,
        VaultItem.user_id == user.user_id
    ).first()

    if not item:
        raise HTTPException(status_code=404, detail="Not found")

    return {
        "vault_item_id": item.vault_item_id,
        "encrypted_data": item.encrypted_data,
        "iv": item.iv,
        "auth_tag": item.auth_tag,
        "created_at": item.created_at,
        "updated_at": item.updated_at,
    }


@router.put("/{vault_item_id}", response_model=VaultItemOut)
def update_vault_item(
    vault_item_id: int,
    payload: VaultItemUpdate,
    db: Session = Depends(get_db),
    user=Depends(get_current_user)
):
    item = db.query(VaultItem).filter(
        VaultItem.vault_item_id == vault_item_id,
        VaultItem.user_id == user.user_id
    ).first()

    if not item:
        raise HTTPException(status_code=404, detail="Not found")

    if payload.encrypted_data is not None:
        item.encrypted_data = payload.encrypted_data
    if payload.iv is not None:
        item.iv = payload.iv
    if payload.auth_tag is not None:
        item.auth_tag = payload.auth_tag

    db.commit()
    db.refresh(item)
    return item


@router.delete("/{vault_item_id}", status_code=204)
def delete_vault_item(
    vault_item_id: int,
    db: Session = Depends(get_db),
    user=Depends(get_current_user)
):
    item = db.query(VaultItem).filter(
        VaultItem.vault_item_id == vault_item_id,
        VaultItem.user_id == user.user_id
    ).first()

    if not item:
        raise HTTPException(status_code=404, detail="Not found")

    db.delete(item)
    db.commit()
