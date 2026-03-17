"""线索：CRUD、筛选、导出 CSV。"""
import csv
import io
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.db.deps import get_db
from app.models.lead import Lead
from app.schemas.lead import LeadCreate, LeadOut, LeadUpdate

router = APIRouter(prefix="/leads", tags=["leads"])


@router.get("", response_model=list[LeadOut])
def list_leads(
    account_id: int | None = None,
    platform_id: int | None = None,
    status: str | None = None,
    source: str | None = None,
    db: Session = Depends(get_db),
):
    q = db.query(Lead)
    if account_id is not None:
        q = q.filter(Lead.account_id == account_id)
    if platform_id is not None:
        q = q.filter(Lead.platform_id == platform_id)
    if status:
        q = q.filter(Lead.status == status)
    if source:
        q = q.filter(Lead.source == source)
    return q.order_by(Lead.id.desc()).all()


@router.post("", response_model=LeadOut)
def create_lead(payload: LeadCreate, db: Session = Depends(get_db)):
    obj = Lead(**payload.model_dump())
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return obj


@router.patch("/{lead_id}", response_model=LeadOut)
def update_lead(lead_id: int, payload: LeadUpdate, db: Session = Depends(get_db)):
    obj = db.get(Lead, lead_id)
    if not obj:
        raise HTTPException(status_code=404, detail="Not found")
    data = payload.model_dump(exclude_unset=True)
    for k, v in data.items():
        setattr(obj, k, v)
    db.commit()
    db.refresh(obj)
    return obj


@router.delete("/{lead_id}")
def delete_lead(lead_id: int, db: Session = Depends(get_db)):
    obj = db.get(Lead, lead_id)
    if obj:
        db.delete(obj)
        db.commit()
    return {"ok": True}


@router.get("/export/csv")
def export_leads_csv(
    account_id: int | None = None,
    platform_id: int | None = None,
    status: str | None = None,
    db: Session = Depends(get_db),
):
    q = db.query(Lead)
    if account_id is not None:
        q = q.filter(Lead.account_id == account_id)
    if platform_id is not None:
        q = q.filter(Lead.platform_id == platform_id)
    if status:
        q = q.filter(Lead.status == status)
    rows = q.order_by(Lead.id.desc()).all()

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["id", "account_id", "platform_id", "contact", "source", "status", "city", "leave_time", "notes"])
    for r in rows:
        writer.writerow([r.id, r.account_id, r.platform_id, r.contact, r.source, r.status, r.city, r.leave_time, r.notes])
    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=leads.csv"},
    )
