"""品牌营销与竞品监测（骨架）：占位接口。"""
from fastapi import APIRouter

router = APIRouter(prefix="/brands", tags=["brands"])


@router.get("/overview")
def brand_overview():
    """品牌营销总览（骨架）。"""
    return {"topics_count": 0, "accounts_count": 0, "posts_count": 0, "live_sessions": 0, "exposure": 0, "sales": 0}


@router.get("/competitors")
def list_competitors():
    """竞品列表（骨架）。"""
    return {"items": []}


@router.get("/hot_topics")
def hot_topics(platform: str | None = None):
    """行业热点（骨架）。"""
    return {"items": [], "platform": platform or "all"}
