"""
通过 YouTube Data API v3 拉取频道最新真实数据（订阅数、视频数、播放量、频道名、简介、头像等）。
支持多 Key 配置：一个失败（如配额用尽、Key 无效）自动换下一个重试。
"""

import json
import urllib.error
import urllib.parse
import urllib.request


def _parse_int(val, default: int = 0) -> int:
    if val is None:
        return default
    try:
        return int(val)
    except (TypeError, ValueError):
        return default


def _request_channel(url: str) -> tuple[dict | None, bool]:
    """
    请求一次 channels API。返回 (data, retry_with_next_key)。
    retry_with_next_key=True 表示当前 Key 有问题（403/401 等），应换下一个 Key 重试；
    False 表示要么成功拿到 data，要么频道不存在等无需换 Key。
    """
    try:
        with urllib.request.urlopen(url, timeout=15) as resp:
            data = json.loads(resp.read().decode())
    except urllib.error.HTTPError as e:
        if e.code in (400, 401, 403):
            return None, True
        return None, False
    except (urllib.error.URLError, OSError, json.JSONDecodeError):
        return None, False
    items = data.get("items") or []
    if not items:
        return None, False
    item = items[0]
    snippet = item.get("snippet") or {}
    statistics = item.get("statistics") or {}
    thumbnails = snippet.get("thumbnails") or {}
    thumb = thumbnails.get("default") or thumbnails.get("medium") or {}
    return {
        "title": (snippet.get("title") or "")[:120],
        "description": (snippet.get("description") or "")[:2000],
        "thumbnail_url": (thumb.get("url") or "")[:512],
        "subscriber_count": _parse_int(statistics.get("subscriberCount")),
        "video_count": _parse_int(statistics.get("videoCount")),
        "view_count": _parse_int(statistics.get("viewCount")),
    }, False


def fetch_channel_by_id(api_key: str, channel_id: str) -> tuple[dict | None, bool]:
    """
    按频道 ID（如 UCxxxx）拉取。返回 (data, retry_with_next_key)。
    """
    if not api_key or not channel_id or not channel_id.strip():
        return None, False
    channel_id = channel_id.strip()
    params = urllib.parse.urlencode({
        "part": "snippet,statistics",
        "id": channel_id,
        "key": api_key,
    })
    url = f"https://www.googleapis.com/youtube/v3/channels?{params}"
    return _request_channel(url)


def fetch_channel_by_username(api_key: str, username: str) -> tuple[dict | None, bool]:
    """按用户名（如 zackyo，不含 @）拉取。返回 (data, retry_with_next_key)。"""
    if not api_key or not username or not username.strip():
        return None, False
    username = username.strip().lstrip("@")
    params = urllib.parse.urlencode({
        "part": "snippet,statistics",
        "forUsername": username,
        "key": api_key,
    })
    url = f"https://www.googleapis.com/youtube/v3/channels?{params}"
    return _request_channel(url)


def _fetch_youtube_channel_one_key(api_key: str, handle: str) -> tuple[dict | None, bool]:
    """单 Key 拉取，返回 (data, retry_with_next_key)。"""
    if not handle or not handle.strip():
        return None, False
    handle = handle.strip()
    if handle.startswith("UC") and len(handle) == 24:
        return fetch_channel_by_id(api_key, handle)
    return fetch_channel_by_username(api_key, handle)


def fetch_youtube_channel(api_key: str, handle: str) -> dict | None:
    """
    单 Key：根据 handle 自动判断频道 ID 或用户名拉取。返回 data 或 None。
    """
    data, _ = _fetch_youtube_channel_one_key(api_key, handle)
    return data


def fetch_youtube_channel_with_keys(api_keys: list[str], handle: str) -> dict | None:
    """
    多 Key 轮询：依次用每个 Key 请求，若返回 retry_with_next_key 则换下一个 Key 重试，直到成功或全部失败。
    """
    if not handle or not handle.strip():
        return None
    for api_key in api_keys:
        if not api_key or not api_key.strip():
            continue
        data, retry = _fetch_youtube_channel_one_key(api_key.strip(), handle)
        if data is not None:
            return data
        if not retry:
            return None
    return None


def _get_uploads_playlist_id(api_key: str, handle: str) -> tuple[str | None, bool]:
    """获取频道「上传」播放列表 ID。返回 (playlist_id, retry_with_next_key)。"""
    if not handle or not api_key:
        return None, False
    handle = handle.strip()
    if handle.startswith("UC") and len(handle) == 24:
        params = urllib.parse.urlencode({"part": "contentDetails", "id": handle, "key": api_key})
    else:
        username = handle.lstrip("@")
        params = urllib.parse.urlencode({"part": "contentDetails", "forUsername": username, "key": api_key})
    url = f"https://www.googleapis.com/youtube/v3/channels?{params}"
    try:
        with urllib.request.urlopen(url, timeout=15) as resp:
            data = json.loads(resp.read().decode())
    except urllib.error.HTTPError as e:
        if e.code in (400, 401, 403):
            return None, True
        return None, False
    except (urllib.error.URLError, OSError, json.JSONDecodeError):
        return None, False
    items = data.get("items") or []
    if not items:
        return None, False
    uploads = (items[0].get("contentDetails") or {}).get("relatedPlaylists") or {}
    playlist_id = (uploads.get("uploads") or "").strip()
    return playlist_id if playlist_id else None, False


def _fetch_playlist_items(api_key: str, playlist_id: str, max_results: int = 50) -> tuple[list[dict], bool]:
    """拉取播放列表中的视频项。返回 (list of {video_id, title, thumbnail_url, published_at}, retry)."""
    params = urllib.parse.urlencode({
        "part": "snippet,contentDetails",
        "playlistId": playlist_id,
        "maxResults": min(max_results, 50),
        "key": api_key,
    })
    url = f"https://www.googleapis.com/youtube/v3/playlistItems?{params}"
    try:
        with urllib.request.urlopen(url, timeout=15) as resp:
            data = json.loads(resp.read().decode())
    except urllib.error.HTTPError as e:
        if e.code in (400, 401, 403):
            return [], True
        return [], False
    except (urllib.error.URLError, OSError, json.JSONDecodeError):
        return [], False
    items = data.get("items") or []
    out = []
    for it in items:
        vid = (it.get("contentDetails") or {}).get("videoId") or ""
        sn = it.get("snippet") or {}
        thumb = (sn.get("thumbnails") or {}).get("medium") or (sn.get("thumbnails") or {}).get("default") or {}
        out.append({
            "video_id": vid,
            "title": (sn.get("title") or "")[:200],
            "thumbnail_url": (thumb.get("url") or "")[:512],
            "published_at": (sn.get("publishedAt") or "")[:30],
        })
    return out, False


def _parse_duration(iso_duration: str) -> str:
    """将 ISO 8601 时长（如 PT5M27S）转为 5:27 或 1:02:03 格式。"""
    if not iso_duration or not isinstance(iso_duration, str):
        return ""
    import re
    s = iso_duration.strip().upper()
    hours = 0
    minutes = 0
    seconds = 0
    h = re.search(r"(\d+)H", s)
    if h:
        hours = int(h.group(1))
    m = re.search(r"(\d+)M", s)
    if m:
        minutes = int(m.group(1))
    sec = re.search(r"(\d+)S", s)
    if sec:
        seconds = int(sec.group(1))
    if hours > 0:
        return f"{hours}:{minutes:02d}:{seconds:02d}"
    return f"{minutes}:{seconds:02d}"


def _fetch_videos_statistics(api_key: str, video_ids: list[str]) -> tuple[dict[str, int], dict[str, str]]:
    """批量获取视频播放数与时长。返回 (view_count_by_id, duration_by_id)。"""
    if not video_ids:
        return {}, {}
    ids = ",".join(video_ids[:50])
    params = urllib.parse.urlencode({"part": "statistics,contentDetails", "id": ids, "key": api_key})
    url = f"https://www.googleapis.com/youtube/v3/videos?{params}"
    try:
        with urllib.request.urlopen(url, timeout=15) as resp:
            data = json.loads(resp.read().decode())
    except (urllib.error.HTTPError, urllib.error.URLError, OSError, json.JSONDecodeError):
        return {}, {}
    view_result = {}
    duration_result = {}
    for it in data.get("items") or []:
        vid = it.get("id") or ""
        stat = it.get("statistics") or {}
        view_result[vid] = _parse_int(stat.get("viewCount"), 0)
        content = it.get("contentDetails") or {}
        duration_result[vid] = _parse_duration(content.get("duration") or "")
    return view_result, duration_result


def fetch_channel_videos_with_keys(api_keys: list[str], handle: str, max_results: int = 24) -> list[dict]:
    """
    拉取频道「上传」列表中的视频（参考官方展示）。每个元素含 video_id, title, thumbnail_url, published_at, view_count, url。
    """
    playlist_id = None
    used_key = None
    for api_key in api_keys:
        if not api_key or not api_key.strip():
            continue
        key = api_key.strip()
        pid, retry = _get_uploads_playlist_id(key, handle)
        if pid:
            playlist_id = pid
            used_key = key
            break
        if not retry:
            break
    if not playlist_id or not used_key:
        return []
    items, _ = _fetch_playlist_items(used_key, playlist_id, max_results)
    if not items:
        return []
    video_ids = [x["video_id"] for x in items if x["video_id"]]
    view_stats, duration_by_id = _fetch_videos_statistics(used_key, video_ids)
    for it in items:
        it["view_count"] = view_stats.get(it["video_id"], 0)
        it["duration"] = duration_by_id.get(it["video_id"], "")
        it["url"] = f"https://www.youtube.com/watch?v={it['video_id']}" if it["video_id"] else ""
    return items
