from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.core.auth import get_current_user, get_permissions_for_role
from app.db.deps import get_db
from app.models.account import Account
from app.models.content import ContentDraft, DistributionTask
from app.models.platform import Platform
from app.models.user import User
from app.schemas.content import (
    ContentDraftCreate,
    ContentDraftOut,
    ContentDraftUpdate,
    ReviewAction,
)

router = APIRouter(prefix="/drafts", tags=["drafts"])


@router.get("", response_model=list[ContentDraftOut])
def list_drafts(
    db: Session = Depends(get_db),
    status: str | None = Query(None, description="状态筛选: draft/submitted/approved/rejected"),
    platform_id: int | None = Query(None, description="平台 ID"),
    account_id: int | None = Query(None, description="账号 ID"),
    keyword: str | None = Query(None, description="关键词，匹配标题或正文"),
):
    try:
        q = db.query(ContentDraft).order_by(ContentDraft.id.desc())
        if status:
            q = q.filter(ContentDraft.status == status)
        if account_id is not None:
            q = q.filter(ContentDraft.account_id == account_id)
        if platform_id is not None:
            q = q.join(Account).filter(Account.platform_id == platform_id)
        if keyword and keyword.strip():
            kw = f"%{keyword.strip()}%"
            q = q.filter(or_(ContentDraft.title.ilike(kw), ContentDraft.body.ilike(kw)))
        return q.all()
    except Exception:
        return []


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
def review_action(
    draft_id: int,
    payload: ReviewAction,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    perms = get_permissions_for_role(user.role, db)
    if payload.action == "submit":
        if "drafts_submit" not in perms:
            raise HTTPException(status_code=403, detail="无提审权限")
    elif payload.action in ("approve", "reject"):
        if "drafts_approve" not in perms:
            raise HTTPException(status_code=403, detail="无通过/驳回权限")
    else:
        raise HTTPException(status_code=400, detail="Invalid action")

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
def create_distribution_tasks(
    draft_id: int,
    platform_ids: str | None = None,
    account_ids: str | None = None,
    db: Session = Depends(get_db),
):
    """Create distribution tasks from an approved draft.

    V3: support multi-platform AND multi-account distribution.

    Query params:
      - platform_ids: comma separated platform ids (e.g. "1,2,3")
      - account_ids: comma separated account ids (e.g. "10,11")

    Rules:
      - If platform_ids not provided, defaults to draft.account.platform_id
      - If account_ids not provided, defaults to draft.account_id
      - If both provided, creates N(platform_ids) x M(account_ids) tasks
      - If only account_ids provided, platforms are derived from each account.platform_id
    """
    draft = db.get(ContentDraft, draft_id)
    if not draft:
        raise HTTPException(status_code=404, detail="Not found")
    if draft.status != "approved":
        raise HTTPException(status_code=400, detail="Draft must be approved")

    def parse_ids(raw: str | None) -> list[int] | None:
        if raw is None or raw.strip() == "":
            return None
        try:
            return [int(x) for x in raw.split(",") if x.strip()]
        except Exception:
            raise HTTPException(status_code=400, detail="ids must be comma separated ints")

    platform_id_list = parse_ids(platform_ids)
    account_id_list = parse_ids(account_ids)

    # defaults
    if platform_id_list is None:
        platform_id_list = [draft.account.platform_id]
    if account_id_list is None:
        account_id_list = [draft.account_id]

    # create tasks
    created = 0

    # If platforms omitted but accounts provided, derive platform for each account
    if platform_ids is None and account_ids is not None:
        from app.models.account import Account

        for aid in account_id_list:
            acc = db.get(Account, aid)
            if not acc:
                continue
            task = DistributionTask(
                draft_id=draft.id,
                platform_id=acc.platform_id,
                account_id=acc.id,
                scheduled_at="",
            )
            db.add(task)
            created += 1
    else:
        for pid in platform_id_list:
            platform = db.get(Platform, pid)
            if not platform:
                continue
            for aid in account_id_list:
                task = DistributionTask(
                    draft_id=draft.id,
                    platform_id=pid,
                    account_id=aid,
                    scheduled_at="",
                )
                db.add(task)
                created += 1

    db.commit()

    return {"ok": True, "created": created}
