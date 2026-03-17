"""绩效考核：KPI 任务 CRUD、完成统计、排名。"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.db.deps import get_db
from app.models.kpi_task import KpiTask
from app.models.user import User
from app.schemas.kpi import KpiTaskCreate, KpiTaskOut, KpiTaskUpdate

router = APIRouter(prefix="/kpi", tags=["kpi"])


@router.get("", response_model=list[KpiTaskOut])
def list_kpi_tasks(
    assignee_id: int | None = None,
    status: str | None = None,
    db: Session = Depends(get_db),
):
    q = db.query(KpiTask)
    if assignee_id is not None:
        q = q.filter(KpiTask.assignee_id == assignee_id)
    if status:
        q = q.filter(KpiTask.status == status)
    return q.order_by(KpiTask.period_start.desc()).all()


@router.post("", response_model=KpiTaskOut)
def create_kpi_task(payload: KpiTaskCreate, db: Session = Depends(get_db)):
    obj = KpiTask(**payload.model_dump())
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return obj


@router.patch("/{task_id}", response_model=KpiTaskOut)
def update_kpi_task(task_id: int, payload: KpiTaskUpdate, db: Session = Depends(get_db)):
    obj = db.get(KpiTask, task_id)
    if not obj:
        raise HTTPException(status_code=404, detail="Not found")
    data = payload.model_dump(exclude_unset=True)
    for k, v in data.items():
        setattr(obj, k, v)
    db.commit()
    db.refresh(obj)
    return obj


@router.delete("/{task_id}")
def delete_kpi_task(task_id: int, db: Session = Depends(get_db)):
    obj = db.get(KpiTask, task_id)
    if obj:
        db.delete(obj)
        db.commit()
    return {"ok": True}


@router.get("/stats")
def kpi_stats(
    period_start: str | None = Query(None, description="YYYY-MM-DD"),
    period_end: str | None = Query(None, description="YYYY-MM-DD"),
    db: Session = Depends(get_db),
):
    """任务完成统计：任务数、已认领/已完成/获奖励数，认领率、完成率。"""
    q = db.query(KpiTask)
    if period_start:
        q = q.filter(KpiTask.period_start >= period_start)
    if period_end:
        q = q.filter(KpiTask.period_end <= period_end)
    tasks = q.all()
    total = len(tasks)
    completed = sum(1 for t in tasks if t.status == "completed")
    active = sum(1 for t in tasks if t.status == "active")
    return {
        "total": total,
        "completed": completed,
        "active": active,
        "completion_rate": round(completed / total * 100, 1) if total else 0,
    }


@router.get("/rankings")
def kpi_rankings(
    metric_type: str | None = Query(None),
    period_start: str | None = None,
    period_end: str | None = None,
    limit: int = Query(20, le=100),
    db: Session = Depends(get_db),
):
    """按完成进度/完成值排名（运营人员维度）。"""
    q = db.query(
        KpiTask.assignee_id,
        User.name.label("assignee_name"),
        func.sum(KpiTask.target_value).label("total_target"),
        func.sum(KpiTask.completed_value).label("total_completed"),
    ).join(User, KpiTask.assignee_id == User.id)
    if metric_type:
        q = q.filter(KpiTask.metric_type == metric_type)
    if period_start:
        q = q.filter(KpiTask.period_start >= period_start)
    if period_end:
        q = q.filter(KpiTask.period_end <= period_end)
    q = q.group_by(KpiTask.assignee_id, User.name)
    rows = q.all()
    # 完成率排序
    result = []
    for r in rows:
        total_target = r.total_target or 0
        total_completed = r.total_completed or 0
        rate = round(total_completed / total_target * 100, 1) if total_target else 0
        result.append({
            "assignee_id": r.assignee_id,
            "assignee_name": r.assignee_name,
            "total_target": total_target,
            "total_completed": total_completed,
            "completion_rate": rate,
        })
    result.sort(key=lambda x: (-x["completion_rate"], -x["total_completed"]))
    return {"rankings": result[:limit]}
