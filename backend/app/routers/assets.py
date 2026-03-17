from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.db.deps import get_db
from app.models.asset import Asset
from app.schemas.asset import AssetCreate, AssetOut, AssetUpdate

router = APIRouter(prefix="/assets", tags=["assets"])


@router.get("", response_model=list[AssetOut])
def list_assets(
    type: str | None = None,
    tags: str | None = Query(None, description="comma separated"),
    db: Session = Depends(get_db),
):
    try:
        q = db.query(Asset)
        if type:
            q = q.filter(Asset.type == type)
        if tags:
            for t in tags.split(","):
                t = t.strip()
                if t:
                    q = q.filter(Asset.tags.contains(t))
        return q.order_by(Asset.id.desc()).all()
    except Exception:
        return []


@router.get("/capacity")
def capacity(db: Session = Depends(get_db)):
    """素材库容量（骨架：返回占位）。"""
    count = db.query(Asset).count()
    return {"assets_count": count, "capacity_used_mb": 0, "capacity_limit_mb": 1024 * 1024}


@router.post("", response_model=AssetOut)
def create_asset(payload: AssetCreate, db: Session = Depends(get_db)):
    obj = Asset(**payload.model_dump())
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return obj


@router.patch("/{asset_id}", response_model=AssetOut)
def update_asset(asset_id: int, payload: AssetUpdate, db: Session = Depends(get_db)):
    obj = db.get(Asset, asset_id)
    data = payload.model_dump(exclude_unset=True)
    for k, v in data.items():
        setattr(obj, k, v)
    db.commit()
    db.refresh(obj)
    return obj


@router.delete("/{asset_id}")
def delete_asset(asset_id: int, db: Session = Depends(get_db)):
    obj = db.get(Asset, asset_id)
    if obj:
        db.delete(obj)
        db.commit()
    return {"ok": True}
