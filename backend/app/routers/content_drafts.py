from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.deps import get_db
from app.models.content import ContentDraft, DistributionTask
from app.models.platform import Platform
from app.schemas.content import (
    ContentDraftCreate,
    ContentDraftOut,
    ContentDraftUpdate,
    ReviewAction,
)

router = APIRouter(prefix="/drafts", tags=["drafts"])


@router.get("", response_model=list[ContentDraftOut])
def list_drafts(db: Session = Depends(get_db)):
    return db.query(ContentDraft).order_by(ContentDraft.id.desc()).all()


@router.post("", response_model=ContentDraftOut)
def create_draft(payload: ContentDraftCreate, db: Session = Depends(get_db)):
    obj = ContentDraft(**payload.model_dump())
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return obj


@router.patch("/{draft_id}", response_model=ContentDraftOut)
def update_draft(draft_id: int, payload: ContentDraftUpdate, db: Session = Depends(get_db)):
    obj = db.get(ContentDraft, draft_id)
    if not obj:
        raise HTTPException(status_code=404, detail="Not found")
    data = payload.model_dump(exclude_unset=True)
    for k, v in data.items():
        setattr(obj, k, v)
    db.commit()
    db.refresh(obj)
    return obj


@router.delete("/{draft_id}")
def delete_draft(draft_id: int, db: Session = Depends(get_db)):
    obj = db.get(ContentDraft, draft_id)
    if obj:
        db.delete(obj)
        db.commit()
    return {"ok": True}


@router.post("/{draft_id}/review", response_model=ContentDraftOut)
def review_action(draft_id: int, payload: ReviewAction, db: Session = Depends(get_db)):
    obj = db.get(ContentDraft, draft_id)
    if not obj:
        raise HTTPException(status_code=404, detail="Not found")

    action = payload.action
    if action == "submit":
        obj.status = "submitted"
        obj.review_note = payload.note
    elif action == "approve":
        obj.status = "approved"
        obj.review_note = payload.note
    elif action == "reject":
        obj.status = "rejected"
        obj.review_note = payload.note
    else:
        raise HTTPException(status_code=400, detail="Invalid action")

    db.commit()
    db.refresh(obj)
    return obj


@router.post("/{draft_id}/distribute")
def create_distribution_tasks(draft_id: int, db: Session = Depends(get_db)):
    """Create distribution tasks from an approved draft.

    V1: auto-create one task targeting the draft's account+platform.
    """
    draft = db.get(ContentDraft, draft_id)
    if not draft:
        raise HTTPException(status_code=404, detail="Not found")
    if draft.status != "approved":
        raise HTTPException(status_code=400, detail="Draft must be approved")

    # derive platform from account
    platform_id = draft.account.platform_id
    platform = db.get(Platform, platform_id)
    if not platform:
        raise HTTPException(status_code=400, detail="Platform not found")

    task = DistributionTask(draft_id=draft.id, platform_id=platform_id, account_id=draft.account_id, scheduled_at="")
    db.add(task)
    db.commit()

    return {"ok": True}
