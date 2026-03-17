"""社媒热点分析、爆款作品分析 数据接口，对应 /social/hotspots 与 /social/viral 页面。
平台统计、趋势与爆款榜单优先从 KOL~KOC 管理的 accounts / account_metrics / channel_videos_cache 聚合，保证数据连续性。"""
import json
from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.db.deps import get_db
from app.models.account import Account
from app.models.account_metric import AccountMetric
from app.models.channel_videos_cache import ChannelVideosCache
from app.models.platform import Platform
from app.models.social_hotspot import (
    HotspotBgm,
    HotspotContentType,
    HotspotPlatformStat,
    HotspotRankItem,
    HotspotSummary,
    HotspotTopic,
    HotspotTrend,
)
from app.models.social_viral import ScriptCard, ScriptLib, ViralWork

router = APIRouter(prefix="/social", tags=["social"])


def _platform_stat_to_dict(r):
    return {"key": r.key, "label": r.label, "count": r.count}


def _trend_to_dict(r):
    return {"date": r.date, "works": r.works, "plays": r.plays, "interact": r.interact, "fans": r.fans}


def _summary_to_dict(r):
    return {"title": r.title, "value": r.value, "change": r.change_val, "up": r.is_up}


def _topic_to_dict(r):
    return {"name": r.name, "value": r.value, "trend": r.trend}


def _rank_to_dict(r):
    return {
        "key": str(r.id),
        "rank": r.rank,
        "title": r.title,
        "tag": r.tag,
        "plays": r.plays,
        "interact": r.interact,
        "comments": r.comments,
        "likes": r.likes,
        "shares": r.shares,
        "fav": r.fav,
    }


def _viral_to_dict(r):
    return {
        "key": str(r.id),
        "rank": r.rank,
        "title": r.title,
        "author": r.author,
        "platform": r.platform,
        "plays": r.plays,
        "likes": r.likes,
        "comments": r.comments,
        "rate": r.rate,
        "fans": r.fans,
        "videoUrl": r.video_url or None,
    }


def _script_card_to_dict(r):
    import json
    steps = []
    try:
        steps = json.loads(r.steps_json or "[]")
    except Exception:
        pass
    return {
        "title": r.title,
        "type": r.type,
        "platforms": r.platforms,
        "steps": steps,
        "playRange": r.play_range,
        "rateRange": r.rate_range,
        "potential": r.potential,
        "potentialColor": r.potential_color,
    }


def _script_lib_to_dict(r):
    return {"key": str(r.id), "name": r.name, "type": r.type, "platforms": r.platforms, "date": r.date}


def _platforms_from_kol(db: Session) -> list[dict]:
    """从 KOL~KOC 账号表按平台聚合：每平台账号数、总观看量，保证与账号数据一致。"""
    rows = (
        db.query(Platform.key, Platform.name, func.count(Account.id).label("cnt"), func.coalesce(func.sum(Account.views), 0).label("total_views"))
        .join(Account, Account.platform_id == Platform.id)
        .group_by(Platform.id, Platform.key, Platform.name)
        .all()
    )
    if not rows:
        return []
    total_count = sum(r.cnt for r in rows)
    result = [{"key": "all", "label": "全部平台", "count": total_count}]
    for r in rows:
        result.append({"key": (r.key or "").lower(), "label": r.name or r.key or "", "count": r.cnt or 0})
    return result


def _trend_from_metrics(db: Session) -> list[dict]:
    """从 account_metrics 按日期聚合：作品数、播放、互动、涨粉，与数据监测一致。"""
    rows = (
        db.query(
            AccountMetric.date,
            func.coalesce(func.sum(AccountMetric.posts_count), 0).label("works"),
            func.coalesce(func.sum(AccountMetric.plays), 0).label("plays"),
            (func.coalesce(func.sum(AccountMetric.likes), 0) + func.coalesce(func.sum(AccountMetric.comments), 0)).label("interact"),
            func.coalesce(func.sum(AccountMetric.followers_new), 0).label("fans"),
        )
        .group_by(AccountMetric.date)
        .order_by(AccountMetric.date)
        .limit(31)
        .all()
    )
    if not rows:
        return []
    return [{"date": r.date or "", "works": int(r.works or 0), "plays": int(r.plays or 0), "interact": int(r.interact or 0), "fans": int(r.fans or 0)} for r in rows]


def _viral_works_from_kol_cache(db: Session, top_n: int = 30) -> list[dict]:
    """从 channel_videos_cache 汇总所有 KOL 频道视频，按播放量排序取 top，与 KOL 作品展示同源。"""
    caches = db.query(ChannelVideosCache).join(Account).join(Platform).all()
    all_videos = []
    for c in caches:
        try:
            items = json.loads(c.videos_json or "[]")
        except Exception:
            continue
        account = c.account
        platform_name = account.platform.name if account and account.platform else "YouTube"
        author = f"@{getattr(account, 'handle', '') or getattr(account, 'display_name', '')}" if account else ""
        for v in items:
            vid = v.get("video_id") or v.get("id") or ""
            view_count = int(v.get("view_count") or 0)
            title = (v.get("title") or "")[:200]
            url = v.get("url") or (f"https://www.youtube.com/watch?v={vid}" if vid else "")
            thumb = (v.get("thumbnail_url") or "")[:512]
            all_videos.append({
                "view_count": view_count,
                "title": title,
                "author": author,
                "platform": platform_name,
                "url": url,
                "thumbnail_url": thumb,
                "published_at": v.get("published_at") or "",
            })
    all_videos.sort(key=lambda x: x["view_count"], reverse=True)
    top = all_videos[:top_n]
    result = []
    for i, v in enumerate(top, 1):
        vc = v["view_count"]
        if vc >= 1_000_000:
            plays_str = f"{vc / 1_000_000:.1f}M"
        elif vc >= 1_000:
            plays_str = f"{vc / 1_000:.1f}K"
        else:
            plays_str = str(vc)
        result.append({
            "key": str(i),
            "rank": i,
            "title": v["title"] or "—",
            "author": v["author"] or "—",
            "platform": v["platform"],
            "plays": plays_str,
            "likes": "—",
            "comments": "—",
            "rate": "—",
            "fans": "—",
            "videoUrl": v["url"] or None,
            "thumbnailUrl": v.get("thumbnail_url") or None,
        })
    return result


@router.get("/hotspots")
def get_hotspots_data(db: Session = Depends(get_db)):
    """社媒热点分析页所需全部数据。平台统计与趋势优先从 KOL/数据监测聚合，保证与 KOL 管理数据连续。"""
    platforms_from_kol = _platforms_from_kol(db)
    if platforms_from_kol:
        platforms = platforms_from_kol
    else:
        rows = db.query(HotspotPlatformStat).order_by(HotspotPlatformStat.sort_order, HotspotPlatformStat.id).all()
        platforms = [_platform_stat_to_dict(p) for p in rows]

    trend_from_metrics = _trend_from_metrics(db)
    if trend_from_metrics:
        trend = trend_from_metrics
    else:
        rows = db.query(HotspotTrend).order_by(HotspotTrend.sort_order, HotspotTrend.id).all()
        trend = [_trend_to_dict(t) for t in rows]

    summaries = db.query(HotspotSummary).order_by(HotspotSummary.sort_order, HotspotSummary.id).all()
    topics = db.query(HotspotTopic).order_by(HotspotTopic.sort_order, HotspotTopic.id).all()
    bgms = db.query(HotspotBgm).order_by(HotspotBgm.sort_order, HotspotBgm.id).all()
    content_types = db.query(HotspotContentType).order_by(HotspotContentType.sort_order, HotspotContentType.id).all()
    rank_items = db.query(HotspotRankItem).order_by(HotspotRankItem.sort_order, HotspotRankItem.rank, HotspotRankItem.id).all()
    return {
        "platforms": platforms,
        "trend": trend,
        "summary": [_summary_to_dict(s) for s in summaries],
        "topics": [_topic_to_dict(t) for t in topics],
        "bgm": [_topic_to_dict(b) for b in bgms],
        "contentTypes": [{"name": c.name, "value": c.value} for c in content_types],
        "rank": [_rank_to_dict(r) for r in rank_items],
    }


@router.get("/viral")
def get_viral_data(db: Session = Depends(get_db)):
    """爆款作品分析页所需全部数据。作品榜单 = 响应中的 viralWorks 字段；
    优先从 KOL 频道视频缓存 channel_videos_cache 聚合（与 KOL 管理同源），无缓存时用 viral_works 表。"""
    viral_from_kol = _viral_works_from_kol_cache(db, top_n=30)
    if viral_from_kol:
        viral_works = viral_from_kol
    else:
        works = db.query(ViralWork).order_by(ViralWork.sort_order, ViralWork.rank, ViralWork.id).all()
        viral_works = [_viral_to_dict(w) for w in works]
    cards = db.query(ScriptCard).order_by(ScriptCard.sort_order, ScriptCard.id).all()
    lib = db.query(ScriptLib).order_by(ScriptLib.sort_order, ScriptLib.id).all()
    return {
        "viralWorks": viral_works,
        "scriptCards": [_script_card_to_dict(c) for c in cards],
        "scriptLib": [_script_lib_to_dict(l) for l in lib],
    }
