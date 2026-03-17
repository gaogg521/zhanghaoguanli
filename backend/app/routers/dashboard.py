"""数据大盘：汇总、图表数据、账号排行榜。"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.db.deps import get_db
from app.models.account_metric import AccountMetric
from app.models.account import Account
from app.models.platform import Platform
from app.models.content import ContentDraft, DistributionTask

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/summary")
def summary(
    date_from: str | None = Query(None, description="YYYY-MM-DD"),
    date_to: str | None = Query(None, description="YYYY-MM-DD"),
    db: Session = Depends(get_db),
):
    """核心运营数据汇总（新增作品、互动量、直播、线索等）。"""
    try:
        q = db.query(
            func.coalesce(func.sum(AccountMetric.followers_new), 0).label("followers_new"),
            func.coalesce(func.sum(AccountMetric.posts_count), 0).label("posts_count"),
            func.coalesce(func.sum(AccountMetric.plays), 0).label("plays"),
            func.coalesce(func.sum(AccountMetric.likes), 0).label("likes"),
            func.coalesce(func.sum(AccountMetric.comments), 0).label("comments"),
            func.coalesce(func.sum(AccountMetric.shares), 0).label("shares"),
            func.coalesce(func.sum(AccountMetric.live_sessions), 0).label("live_sessions"),
            func.coalesce(func.sum(AccountMetric.live_sales_amount), 0).label("live_sales_amount"),
            func.coalesce(func.sum(AccountMetric.leads_count), 0).label("leads_count"),
        )
        if date_from:
            q = q.filter(AccountMetric.date >= date_from)
        if date_to:
            q = q.filter(AccountMetric.date <= date_to)
        row = q.first()
        if not row:
            return {k: 0 for k in ("followers_new", "posts_count", "plays", "likes", "comments", "shares", "live_sessions", "live_sales_amount", "leads_count")}
        return {
            "followers_new": row.followers_new or 0,
            "posts_count": row.posts_count or 0,
            "plays": row.plays or 0,
            "likes": row.likes or 0,
            "comments": row.comments or 0,
            "shares": row.shares or 0,
            "live_sessions": row.live_sessions or 0,
            "live_sales_amount": row.live_sales_amount or 0,
            "leads_count": row.leads_count or 0,
        }
    except Exception:
        return {
            "followers_new": 0,
            "posts_count": 0,
            "plays": 0,
            "likes": 0,
            "comments": 0,
            "shares": 0,
            "live_sessions": 0,
            "live_sales_amount": 0,
            "leads_count": 0,
        }


@router.get("/chart/trend")
def chart_trend(
    metric: str = Query("followers_new", description="followers_new|posts_count|plays|likes|..."),
    date_from: str | None = None,
    date_to: str | None = None,
    group_by: str = Query("date", description="date|platform"),
    db: Session = Depends(get_db),
):
    """趋势数据：按日或按平台聚合。"""
    col = getattr(AccountMetric, metric, AccountMetric.followers_new)
    if group_by == "platform":
        q = (
            db.query(Platform.name, func.sum(col).label("value"))
            .select_from(AccountMetric)
            .join(Account, AccountMetric.account_id == Account.id)
            .join(Platform, Account.platform_id == Platform.id)
        )
        if date_from:
            q = q.filter(AccountMetric.date >= date_from)
        if date_to:
            q = q.filter(AccountMetric.date <= date_to)
        q = q.group_by(Platform.id, Platform.name)
        rows = q.all()
        return {"labels": [r.name for r in rows], "values": [r.value for r in rows]}
    else:
        q = db.query(AccountMetric.date, func.sum(col).label("value")).select_from(AccountMetric).group_by(AccountMetric.date)
        if date_from:
            q = q.filter(AccountMetric.date >= date_from)
        if date_to:
            q = q.filter(AccountMetric.date <= date_to)
        q = q.order_by(AccountMetric.date)
        rows = q.all()
        return {"labels": [r.date for r in rows], "values": [r.value for r in rows]}


@router.get("/rankings/accounts")
def rankings_accounts(
    sort_by: str = Query("follower_count", description="follower_count|followers_new|plays|likes"),
    period: str = Query("day", description="day|week|month"),
    limit: int = Query(20, le=100),
    db: Session = Depends(get_db),
):
    """账号矩阵排行榜（按粉丝数、互动增量等）。"""
    if sort_by == "follower_count":
        q = db.query(Account).order_by(Account.follower_count.desc()).limit(limit)
        rows = q.all()
        return {
            "rankings": [
                {"account_id": r.id, "handle": r.handle, "display_name": r.display_name, "value": r.follower_count}
                for r in rows
            ]
        }
    # 按监测数据汇总排序
    col = getattr(AccountMetric, sort_by, AccountMetric.followers_new)
    sub = db.query(AccountMetric.account_id, func.sum(col).label("total")).group_by(AccountMetric.account_id).subquery()
    q = db.query(Account, sub.c.total).join(sub, Account.id == sub.c.account_id).order_by(sub.c.total.desc()).limit(limit)
    rows = q.all()
    return {
        "rankings": [
            {"account_id": r[0].id, "handle": r[0].handle, "display_name": r[0].display_name, "value": r[1] or 0}
            for r in rows
        ]
    }
