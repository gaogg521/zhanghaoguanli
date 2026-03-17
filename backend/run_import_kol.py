# 仅用 Python 标准库：读取 kol.csv 并写入 app.db（无需安装依赖）
# 在 backend 目录执行: python run_import_kol.py
#
# CSV 列与系统字段对应：
#   channel_id           → handle          (YouTube 频道 ID)
#   channel_name         → display_name   (频道名字)
#   url                  → home_url       (频道链接)
#   channel_description  → notes          (频道简介)
#   subcount             → follower_count (订阅数)
#   video_count          → works_count    (视频数量)
#   view_count           → views          (播放次数)

import csv
import io
import os
import re
import sqlite3

BACKEND_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BACKEND_DIR, "app.db")
CSV_PATH = os.path.join(os.path.dirname(BACKEND_DIR), "kol.csv")


def parse_int(val, default=0):
    if val is None:
        return default
    if isinstance(val, int):
        return val
    s = str(val).strip().replace(",", "").replace(" ", "")
    if not s:
        return default
    m = re.match(r"-?\d+", s)
    return int(m.group(0)) if m else default


def main():
    if not os.path.isfile(CSV_PATH):
        print(f"CSV 不存在: {CSV_PATH}")
        return
    if not os.path.isfile(DB_PATH):
        print(f"数据库不存在: {DB_PATH}，请先启动一次后端以创建表。")
        return

    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cur = conn.cursor()

    # 确保有 youtube 平台
    cur.execute("SELECT id FROM platforms WHERE key = ?", ("youtube",))
    row = cur.fetchone()
    if row:
        platform_id = row["id"]
    else:
        cur.execute(
            "INSERT INTO platforms (key, name) VALUES (?, ?)",
            ("youtube", "YouTube"),
        )
        platform_id = cur.lastrowid
        conn.commit()
    print(f"使用平台 YouTube id={platform_id}")

    with open(CSV_PATH, "r", encoding="utf-8", errors="replace") as f:
        text = f.read()

    reader = csv.DictReader(io.StringIO(text))
    created = 0
    skipped = 0
    for r in reader:
        channel_id = (r.get("channel_id") or "").strip()
        channel_name = (r.get("channel_name") or "").strip()
        url = ((r.get("url") or "").strip())[:512]
        desc = ((r.get("channel_description") or "").strip())[:2000]
        subcount = parse_int(r.get("subcount"), 0)
        video_count = parse_int(r.get("video_count"), 0)
        view_count = parse_int(r.get("view_count"), 0)
        if not channel_id and not channel_name:
            skipped += 1
            continue
        handle = (channel_id or channel_name or "unknown").strip()[:120]
        display_name = (channel_name or handle)[:120]

        cur.execute(
            "SELECT 1 FROM accounts WHERE platform_id = ? AND handle = ?",
            (platform_id, handle),
        )
        if cur.fetchone():
            skipped += 1
            continue

        cur.execute(
            """INSERT INTO accounts (
                platform_id, handle, display_name, home_url, notes,
                follower_count, works_count, views, likes, comments,
                status, risk_level, region, language
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                platform_id,
                handle,
                display_name,
                url,
                desc,
                subcount,
                video_count,
                view_count,
                0,
                0,
                "active",
                "none",
                "",
                "",
            ),
        )
        created += 1

    conn.commit()
    conn.close()
    print(f"导入完成: 新增 {created} 条, 跳过 {skipped} 条")


if __name__ == "__main__":
    main()
