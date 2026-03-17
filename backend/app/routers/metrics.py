"""账号数据监测：列表、筛选、导出 CSV。"""
import csv
import io
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.db.deps import get_db
from app.models.account_metric import AccountMetric
from app.models.account import Account
from app.models.platform import Platform
from app.schemas.metric import AccountMetricCreate, AccountMetricOut, AccountMetricUpdate

router = APIRouter(prefix="/metrics", tags=["metrics"])


@router.get("", response_model=list[AccountMetricOut])
def list_metrics(
    account_id: int | None = None,
    platform_id: int | None = None,
    date_from: str | None = Query(None, description="YYYY-MM-DD"),
    date_to: str | None = Query(None, description="YYYY-MM-DD"),
    db: Session = Depends(get_db),
):
    q = db.query(AccountMetric)
    if account_id is not None:
        q = q.filter(AccountMetric.account_id == account_id)
    if platform_id is not None:
        q = q.join(Account).filter(Account.platform_id == platform_id)
    if date_from:
        q = q.filter(AccountMetric.date >= date_from)
    if date_to:
        q = q.filter(AccountMetric.date <= date_to)
    return q.order_by(AccountMetric.date.desc(), AccountMetric.id.desc()).all()


@router.post("", response_model=AccountMetricOut)
def create_metric(payload: AccountMetricCreate, db: Session = Depends(get_db)):
    obj = AccountMetric(**payload.model_dump())
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return obj


@router.patch("/{metric_id}", response_model=AccountMetricOut)
def update_metric(metric_id: int, payload: AccountMetricUpdate, db: Session = Depends(get_db)):
    obj = db.get(AccountMetric, metric_id)
    if not obj:
        raise HTTPException(status_code=404, detail="Not found")
    data = payload.model_dump(exclude_unset=True)
    for k, v in data.items():
        setattr(obj, k, v)
    db.commit()
    db.refresh(obj)
    return obj


@router.delete("/{metric_id}")
def delete_metric(metric_id: int, db: Session = Depends(get_db)):
    obj = db.get(AccountMetric, metric_id)
    if obj:
        db.delete(obj)
        db.commit()
    return {"ok": True}


@router.get("/export/csv")
def export_metrics_csv(
    account_id: int | None = None,
    platform_id: int | None = None,
    date_from: str | None = None,
    date_to: str | None = None,
    db: Session = Depends(get_db),
):
    q = db.query(AccountMetric).join(Account).join(Platform)
    if account_id is not None:
        q = q.filter(AccountMetric.account_id == account_id)
    if platform_id is not None:
        q = q.filter(Account.platform_id == platform_id)
    if date_from:
        q = q.filter(AccountMetric.date >= date_from)
    if date_to:
        q = q.filter(AccountMetric.date <= date_to)
    rows = q.order_by(AccountMetric.date.desc()).all()

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "id", "account_id", "date", "followers_new", "posts_count", "plays", "likes", "comments", "shares",
        "live_sessions", "live_viewers", "live_sales_amount", "live_sales_count",
        "topic_participation", "topic_exposure", "leads_count",
    ])
    for r in rows:
        writer.writerow([
            r.id, r.account_id, r.date, r.followers_new, r.posts_count, r.plays, r.likes, r.comments, r.shares,
            r.live_sessions, r.live_viewers, r.live_sales_amount, r.live_sales_count,
            r.topic_participation, r.topic_exposure, r.leads_count,
        ])
    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=account_metrics.csv"},
    )
