from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.deps import get_db
from app.models.platform import Platform
from app.schemas.platform import PlatformCreate, PlatformOut, PlatformUpdate

router = APIRouter(prefix="/platforms", tags=["platforms"])


@router.get("")
def list_platforms(db: Session = Depends(get_db)):
    """列表不再用 response_model，避免库里有空字段时序列化报 500。"""
    try:
        rows = db.query(Platform).order_by(Platform.id.asc()).all()
        return [
            {
                "id": r.id,
                "key": r.key or "",
                "name": r.name or "",
                "owner": getattr(r, "owner", "") or "",
                "purpose": getattr(r, "purpose", "") or "",
                "default_username": getattr(r, "default_username", None),
                "default_password": getattr(r, "default_password", None),
            }
            for r in rows
        ]
    except Exception:
        return []


@router.post("", response_model=PlatformOut)
def create_platform(payload: PlatformCreate, db: Session = Depends(get_db)):
    obj = Platform(
        key=payload.key,
        name=payload.name,
        owner=payload.owner or "",
        purpose=payload.purpose or "",
        default_username=payload.default_username,
        default_password=payload.default_password,
    )
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return obj


@router.patch("/{platform_id}", response_model=PlatformOut)
def update_platform(platform_id: int, payload: PlatformUpdate, db: Session = Depends(get_db)):
    obj = db.get(Platform, platform_id)
    if obj is None:
        raise HTTPException(status_code=404, detail="Not found")
    if payload.key is not None:
        obj.key = payload.key
    if payload.name is not None:
        obj.name = payload.name
    if payload.owner is not None:
        obj.owner = payload.owner
    if payload.purpose is not None:
        obj.purpose = payload.purpose
    if payload.default_username is not None:
        obj.default_username = payload.default_username
    if payload.default_password is not None:
        obj.default_password = payload.default_password
    db.commit()
    db.refresh(obj)
    return obj


@router.delete("/{platform_id}")
def delete_platform(platform_id: int, db: Session = Depends(get_db)):
    obj = db.get(Platform, platform_id)
    if obj:
        db.delete(obj)
        db.commit()
    return {"ok": True}
