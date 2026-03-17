"""
从本地 kol.csv 导入 KOL 到账号表（绑定 YouTube 平台）。

用法（在项目根目录或 backend 目录执行）:
  python -m app.scripts.import_kol_csv
  或指定路径:
  python -m app.scripts.import_kol_csv "D:/path/to/kol.csv"

CSV 列与系统字段对应：
  channel_id           → handle          (YouTube 频道 ID)
  channel_name         → display_name   (频道名字)
  url                  → home_url       (频道链接)
  channel_description  → notes          (频道简介)
  subcount             → follower_count (订阅数)
  video_count          → works_count    (视频数量)
  view_count           → views          (播放次数)
"""

import csv
import io
import os
import re
import sys

# 允许从项目根或 backend 运行
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))

from sqlalchemy.orm import Session

from app.db.session import make_engine, make_session_local
from app.db.migrate import run_sqlite_migrate
from app.core.config import settings
from app.models.account import Account
from app.models.platform import Platform


DEFAULT_CSV_PATH = os.path.join(
    os.path.dirname(__file__),
    "..", "..", "..", "kol.csv"
)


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


def main() -> None:
    csv_path = sys.argv[1] if len(sys.argv) > 1 else DEFAULT_CSV_PATH
    csv_path = os.path.abspath(csv_path)
    if not os.path.isfile(csv_path):
        print(f"文件不存在: {csv_path}")
        sys.exit(1)

    with open(csv_path, "r", encoding="utf-8", errors="replace") as f:
        text = f.read()

    engine = make_engine(settings.db_url)
    run_sqlite_migrate(engine)
    SessionLocal = make_session_local(engine)
    db: Session = SessionLocal()
    try:
        platform = db.query(Platform).filter(Platform.key == "youtube").first()
        if not platform:
            print("错误：请先在「平台」中添加 key 为 youtube 的平台（可运行 python -m app.scripts.seed_v1）")
            sys.exit(1)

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
        print(f"导入完成: 新增 {created} 条, 跳过 {skipped} 条")
    finally:
        db.close()


if __name__ == "__main__":
    main()
