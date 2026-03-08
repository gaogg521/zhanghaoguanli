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
def create_distribution_tasks(draft_id: int, platform_ids: str | None = None, db: Session = Depends(get_db)):
    """Create distribution tasks from an approved draft.

    V2: support multi-platform distribution.

    Query params:
      - platform_ids: comma separated platform ids (e.g. "1,2,3")

    If not provided, defaults to the draft account's platform.
    """
    draft = db.get(ContentDraft, draft_id)
    if not draft:
        raise HTTPException(status_code=404, detail="Not found")
    if draft.status != "approved":
        raise HTTPException(status_code=400, detail="Draft must be approved")

    ids: list[int]
    if platform_ids:
        try:
            ids = [int(x) for x in platform_ids.split(",") if x.strip()]
        except Exception:
            raise HTTPException(status_code=400, detail="platform_ids must be comma separated ints")
    else:
        ids = [draft.account.platform_id]

    # create tasks
    created = 0
    for pid in ids:
        platform = db.get(Platform, pid)
        if not platform:
            continue
        task = DistributionTask(draft_id=draft.id, platform_id=pid, account_id=draft.account_id, scheduled_at="")
        db.add(task)
        created += 1

    db.commit()

    return {"ok": True, "created": created}
