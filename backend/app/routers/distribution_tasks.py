from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.deps import get_db
from app.models.content import DistributionTask
from app.schemas.content import DistributionTaskCreate, DistributionTaskOut, DistributionTaskUpdate

router = APIRouter(prefix="/distribution_tasks", tags=["distribution_tasks"])


@router.get("", response_model=list[DistributionTaskOut])
def list_tasks(db: Session = Depends(get_db)):
    return db.query(DistributionTask).order_by(DistributionTask.id.desc()).all()


@router.post("", response_model=DistributionTaskOut)
def create_task(payload: DistributionTaskCreate, db: Session = Depends(get_db)):
    obj = DistributionTask(**payload.model_dump())
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return obj


@router.patch("/{task_id}", response_model=DistributionTaskOut)
def update_task(task_id: int, payload: DistributionTaskUpdate, db: Session = Depends(get_db)):
    obj = db.get(DistributionTask, task_id)
    if not obj:
        raise HTTPException(status_code=404, detail="Not found")
    data = payload.model_dump(exclude_unset=True)
    for k, v in data.items():
        setattr(obj, k, v)
    db.commit()
    db.refresh(obj)
    return obj


@router.delete("/{task_id}")
def delete_task(task_id: int, db: Session = Depends(get_db)):
    obj = db.get(DistributionTask, task_id)
    if obj:
        db.delete(obj)
        db.commit()
    return {"ok": True}
