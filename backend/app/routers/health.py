from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.db.deps import get_db

router = APIRouter()


@router.get("/health")
def health():
    return {"ok": True}


@router.get("/health/db")
def health_db(db: Session = Depends(get_db)):
    """检查数据库连接与表是否存在，便于排查 500。"""
    try:
        db.execute(text("SELECT 1"))
        db.execute(text("SELECT COUNT(1) FROM sqlite_master WHERE type='table'"))
        return {"ok": True, "db": "connected", "tables": "ok"}
    except Exception as e:
        return {"ok": False, "db": "error", "detail": str(e)}
