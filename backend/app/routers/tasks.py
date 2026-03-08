from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db.deps import get_db
from app.models.task import PublishTask
from app.schemas.task import PublishTaskCreate, PublishTaskOut, PublishTaskUpdate

router = APIRouter(prefix="/tasks", tags=["tasks"])


@router.get("", response_model=list[PublishTaskOut])
def list_tasks(db: Session = Depends(get_db)):
    return db.query(PublishTask).order_by(PublishTask.id.desc()).all()


@router.post("", response_model=PublishTaskOut)
def create_task(payload: PublishTaskCreate, db: Session = Depends(get_db)):
    obj = PublishTask(**payload.model_dump())
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return obj


@router.patch("/{task_id}", response_model=PublishTaskOut)
def update_task(task_id: int, payload: PublishTaskUpdate, db: Session = Depends(get_db)):
    obj = db.get(PublishTask, task_id)
    data = payload.model_dump(exclude_unset=True)
    for k, v in data.items():
        setattr(obj, k, v)
    db.commit()
    db.refresh(obj)
    return obj


@router.delete("/{task_id}")
def delete_task(task_id: int, db: Session = Depends(get_db)):
    obj = db.get(PublishTask, task_id)
    if obj:
        db.delete(obj)
        db.commit()
    return {"ok": True}
