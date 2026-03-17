import csv
import io
import json
import re
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.deps import get_db
from app.models.account import Account
from app.models.channel_videos_cache import ChannelVideosCache
from app.models.platform import Platform
from app.schemas.account import AccountCreate, AccountOut, AccountUpdate
from app.services.youtube_sync import fetch_channel_videos_with_keys, fetch_youtube_channel_with_keys

router = APIRouter(prefix="/accounts", tags=["accounts"])


def _parse_int(val, default: int = 0) -> int:
    if val is None:
        return default
    if isinstance(val, int):
        return val
    s = str(val).strip().replace(",", "").replace(" ", "")
    if not s:
        return default
    m = re.match(r"^-?\d+", s)
    return int(m.group(0)) if m else default


class BatchDeleteBody(BaseModel):
    account_ids: list[int]


class RefreshKolStatsBody(BaseModel):
    """可选：只刷新指定账号 ID 列表；不传或空则刷新所有 YouTube KOL。"""
    account_ids: list[int] | None = None


@router.get("/ids", response_model=list[int])
def list_account_ids(db: Session = Depends(get_db)):
    """返回所有账号 id 列表，用于排查列表与详情是否一致。"""
    try:
        rows = db.query(Account.id).order_by(Account.id.asc()).all()
        return [r[0] for r in rows]
    except Exception:
        return []


@router.get("")
def list_accounts(
    platform_id: int | None = None,
    status: str | None = None,
    region: str | None = None,
    language: str | None = None,
    account_type: str | None = None,
    risk_level: str | None = None,
    db: Session = Depends(get_db),
):
    """列表返回 dict 数组，避免 response_model 校验导致 500。"""
    try:
        q = db.query(Account)
        if platform_id is not None:
            q = q.filter(Account.platform_id == platform_id)
        if status:
            q = q.filter(Account.status == status)
        if region:
            q = q.filter(Account.region == region)
        if language:
            q = q.filter(Account.language == language)
        if account_type:
            q = q.filter(Account.account_type == account_type)
        if risk_level:
            q = q.filter(Account.risk_level == risk_level)
        rows = q.order_by(Account.id.desc()).all()
        return [
            {
                "id": r.id,
                "platform_id": r.platform_id,
                "handle": r.handle or "",
                "display_name": getattr(r, "display_name", "") or "",
                "avatar_url": getattr(r, "avatar_url", "") or "",
                "region": getattr(r, "region", "HK") or "HK",
                "language": getattr(r, "language", "zh-HK") or "zh-HK",
                "follower_count": getattr(r, "follower_count", 0) or 0,
                "certification_type": getattr(r, "certification_type", "") or "",
                "tags": getattr(r, "tags", "") or "",
                "account_type": getattr(r, "account_type", "") or "",
                "bound_ip": getattr(r, "bound_ip", "") or "",
                "bound_device": getattr(r, "bound_device", "") or "",
                "status": getattr(r, "status", "active") or "active",
                "risk_level": getattr(r, "risk_level", "none") or "none",
                "works_count": getattr(r, "works_count", 0) or 0,
                "views": getattr(r, "views", 0) or 0,
                "likes": getattr(r, "likes", 0) or 0,
                "comments": getattr(r, "comments", 0) or 0,
                "home_url": getattr(r, "home_url", "") or "",
                "notes": getattr(r, "notes", "") or "",
            }
            for r in rows
        ]
    except Exception:
        return []


@router.post("", response_model=AccountOut)
def create_account(payload: AccountCreate, db: Session = Depends(get_db)):
    obj = Account(**payload.model_dump())
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return obj


@router.post("/batch_delete")
def batch_delete_accounts(body: BatchDeleteBody, db: Session = Depends(get_db)):
    """批量解绑/删除账号。"""
    account_ids = body.account_ids
    deleted = 0
    for aid in account_ids:
        obj = db.get(Account, aid)
        if obj:
            db.delete(obj)
            deleted += 1
    db.commit()
    return {"ok": True, "deleted": deleted}


@router.post("/import/kol")
def import_kol_csv(file: UploadFile = File(..., description="KOL CSV 文件"), db: Session = Depends(get_db)):
    """
    导入 KOL CSV 到账号表。CSV 列与系统字段对应关系：
    - channel_id      → handle          (YouTube 频道 ID)
    - channel_name    → display_name   (频道名字)
    - url             → home_url       (频道链接)
    - channel_description → notes      (频道简介)
    - subcount        → follower_count (订阅数)
    - video_count     → works_count    (视频数量)
    - view_count      → views          (播放次数)
    自动绑定到 key 为 youtube 的平台；若不存在则报错。
    """
    platform = db.query(Platform).filter(Platform.key == "youtube").first()
    if not platform:
        raise HTTPException(
            status_code=400,
            detail="请先在「平台」管理中添加 key 为 youtube 的平台",
        )
    content = file.file.read()
    try:
        text = content.decode("utf-8", errors="replace")
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"文件编码错误: {e}") from e
    reader = csv.DictReader(io.StringIO(text))
    created = 0
    skipped = 0
    for row in reader:
        channel_id = (row.get("channel_id") or "").strip()
        channel_name = (row.get("channel_name") or "").strip()
        url = (row.get("url") or "").strip()[:512]
        desc = (row.get("channel_description") or "").strip()[:2000]
        subcount = _parse_int(row.get("subcount"), 0)
        video_count = _parse_int(row.get("video_count"), 0)
        view_count = _parse_int(row.get("view_count"), 0)
        if not channel_id and not channel_name:
            skipped += 1
            continue
        handle = (channel_id or channel_name or "").strip() or "unknown"
        existing = (
            db.query(Account)
            .filter(Account.platform_id == platform.id, Account.handle == handle)
            .first()
        )
        if existing:
            skipped += 1
            continue
        obj = Account(
            platform_id=platform.id,
            handle=handle,
            display_name=(channel_name or handle)[:120],
            home_url=url,
            notes=desc,
            follower_count=subcount,
            works_count=video_count,
            views=view_count,
            likes=0,
            comments=0,
            status="active",
            risk_level="none",
            region="",
            language="",
        )
        db.add(obj)
        created += 1
    db.commit()
    return {"ok": True, "created": created, "skipped": skipped}


@router.post("/refresh_kol_stats")
def refresh_kol_stats(body: RefreshKolStatsBody = RefreshKolStatsBody(), db: Session = Depends(get_db)):
    """
    从 YouTube 拉取 KOL/KOC 最新真实数据并写回账号表。
    需要配置 YOUTUBE_API_KEY。仅处理平台为 YouTube 的账号；
    handle 为频道 ID（UC 开头）或用户名，自动识别并请求 API 更新订阅数、视频数、播放量、频道名、简介、头像。
    """
    api_keys = settings.get_youtube_api_keys()
    if not api_keys:
        raise HTTPException(
            status_code=503,
            detail="未配置 YOUTUBE_API_KEY 或 YOUTUBE_API_KEYS，请在 .env 中设置（多个 Key 用逗号分隔，失败自动换下一个）",
        )
    youtube = db.query(Platform).filter(Platform.key == "youtube").first()
    if not youtube:
        raise HTTPException(status_code=400, detail="系统中暂无 YouTube 平台，请先在「平台」中添加 key 为 youtube 的平台")
    ids = (body and body.account_ids) or None
    if ids:
        accounts = db.query(Account).filter(Account.platform_id == youtube.id, Account.id.in_(ids)).all()
    else:
        accounts = db.query(Account).filter(Account.platform_id == youtube.id).all()
    updated = 0
    failed = 0
    errors: list[str] = []
    for acc in accounts:
        data = fetch_youtube_channel_with_keys(api_keys, acc.handle or "")
        if not data:
            failed += 1
            errors.append(f"账号 {acc.id} ({acc.handle}) 拉取失败或未找到")
            continue
        acc.display_name = data.get("title") or acc.display_name
        acc.notes = data.get("description") or acc.notes
        if data.get("thumbnail_url"):
            acc.avatar_url = data["thumbnail_url"]
        acc.follower_count = data.get("subscriber_count", acc.follower_count)
        acc.works_count = data.get("video_count", acc.works_count)
        acc.views = data.get("view_count", acc.views)
        updated += 1
    db.commit()
    return {"ok": True, "updated": updated, "failed": failed, "errors": errors[:20] if errors else None}


@router.get("/export/csv")
def export_accounts_csv(
    platform_id: int | None = None,
    status: str | None = None,
    region: str | None = None,
    language: str | None = None,
    account_type: str | None = None,
    risk_level: str | None = None,
    db: Session = Depends(get_db),
):
    q = db.query(Account).join(Platform)
    if platform_id is not None:
        q = q.filter(Account.platform_id == platform_id)
    if status:
        q = q.filter(Account.status == status)
    if region:
        q = q.filter(Account.region == region)
    if language:
        q = q.filter(Account.language == language)
    if account_type:
        q = q.filter(Account.account_type == account_type)
    if risk_level:
        q = q.filter(Account.risk_level == risk_level)
    rows = q.order_by(Account.id.desc()).all()

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "id", "platform_id", "handle", "display_name", "avatar_url", "follower_count", "certification_type",
        "tags", "account_type", "bound_ip", "bound_device", "status", "risk_level",
        "works_count", "views", "likes", "comments", "region", "language", "home_url", "notes",
    ])
    for r in rows:
        writer.writerow([
            r.id, r.platform_id, r.handle, r.display_name, r.avatar_url, r.follower_count, r.certification_type,
            r.tags, r.account_type, r.bound_ip, r.bound_device, r.status, r.risk_level,
            r.works_count, r.views, r.likes, r.comments, r.region, r.language, r.home_url, r.notes,
        ])
    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=accounts.csv"},
    )


# 频道视频列表缓存有效期（小时），过期后再次请求会重新拉取并更新缓存
CHANNEL_VIDEOS_CACHE_HOURS = 24


@router.get("/{account_id}/channel_videos")
def get_account_channel_videos(
    account_id: int,
    refresh: bool = Query(False, description="为 true 时忽略缓存，强制从 YouTube 重新拉取"),
    db: Session = Depends(get_db),
):
    """拉取该 KOL 频道下的视频列表（仅支持 YouTube）。结果在本地缓存 24 小时，同账号重复打开详情页直接读缓存；传 refresh=true 可强制刷新。"""
    obj = db.query(Account).filter(Account.id == account_id).first()
    if not obj:
        raise HTTPException(status_code=404, detail="Account not found")
    platform = db.query(Platform).filter(Platform.id == obj.platform_id).first()
    if not platform or platform.key != "youtube":
        return []

    # 使用 UTC 时间写入缓存，SQLite 存为 naive datetime
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    cutoff = now - timedelta(hours=CHANNEL_VIDEOS_CACHE_HOURS)
    if not refresh:
        row = db.query(ChannelVideosCache).filter(ChannelVideosCache.account_id == account_id).first()
        if row and (row.cached_at or now) >= cutoff:
            try:
                return json.loads(row.videos_json or "[]")
            except (TypeError, ValueError):
                pass

    api_keys = settings.get_youtube_api_keys()
    if not api_keys:
        raise HTTPException(
            status_code=503,
            detail="未配置 YOUTUBE_API_KEY 或 YOUTUBE_API_KEYS",
        )
    handle = (obj.handle or "").strip()
    if not handle:
        return []
    items = fetch_channel_videos_with_keys(api_keys, handle, max_results=24)

    row = db.query(ChannelVideosCache).filter(ChannelVideosCache.account_id == account_id).first()
    if row:
        row.cached_at = now
        row.videos_json = json.dumps(items, ensure_ascii=False)
    else:
        db.add(ChannelVideosCache(account_id=account_id, cached_at=now, videos_json=json.dumps(items, ensure_ascii=False)))
    db.commit()
    return items


@router.get("/{account_id}", response_model=AccountOut)
def get_account(account_id: int, db: Session = Depends(get_db)):
    obj = db.query(Account).filter(Account.id == account_id).first()
    if not obj:
        raise HTTPException(status_code=404, detail="Account not found")
    return obj


@router.patch("/{account_id}", response_model=AccountOut)
def update_account(account_id: int, payload: AccountUpdate, db: Session = Depends(get_db)):
    obj = db.get(Account, account_id)
    if not obj:
        raise HTTPException(status_code=404, detail="Account not found")
    data = payload.model_dump(exclude_unset=True)
    for k, v in data.items():
        setattr(obj, k, v)
    db.commit()
    db.refresh(obj)
    return obj


@router.delete("/{account_id}")
def delete_account(account_id: int, db: Session = Depends(get_db)):
    obj = db.get(Account, account_id)
    if obj:
        db.delete(obj)
        db.commit()
    return {"ok": True}
