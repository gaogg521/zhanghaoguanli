"""素材库示例数据：每种类型（video/image/audio/text/link）各一条。

运行: cd backend && ..\\.venv\\Scripts\\python -m app.scripts.seed_assets
"""

from sqlalchemy.orm import Session

from app.db.session import make_engine, make_session_local
from app.db.migrate import run_sqlite_migrate
from app.core.config import settings
from app.models.asset import Asset
from app.models.platform import Platform
from app.models.account import Account

# 每种类型一条示例：(type, title, source, path_or_url, tags, notes, status)
ASSET_SAMPLES = [
    (
        "video",
        "ROO 5v5 对局录像（示例）",
        "local",
        "C:\\assets\\videos\\roo_5v5_demo.mp4",
        "游戏,录像,ROO",
        "示例视频素材，用于稿件封面或分发。",
        "ready",
    ),
    (
        "image",
        "活动海报主图（示例）",
        "local",
        "C:\\assets\\images\\event_poster_main.png",
        "海报,活动,品牌",
        "示例图片素材。",
        "ready",
    ),
    (
        "audio",
        "宣传语音包（示例）",
        "local",
        "C:\\assets\\audio\\promo_voice.mp3",
        "语音,宣传",
        "示例音频素材。",
        "ready",
    ),
    (
        "text",
        "活动文案模板（示例）",
        "local",
        "C:\\assets\\texts\\event_copy_template.txt",
        "文案,模板",
        "示例文本素材，可用于多平台复制。",
        "ready",
    ),
    (
        "link",
        "官网预约页链接（示例）",
        "link",
        "https://roocasia.com/event/pre-register",
        "链接,官网,预约",
        "示例链接素材。",
        "ready",
    ),
]


def main() -> None:
    engine = make_engine(settings.db_url)
    run_sqlite_migrate(engine)
    SessionLocal = make_session_local(engine)
    db: Session = SessionLocal()
    try:
        platform = db.query(Platform).order_by(Platform.id).first()
        account = db.query(Account).order_by(Account.id).first()
        platform_id = platform.id if platform else None
        account_id = account.id if account else None

        created = 0
        for row in ASSET_SAMPLES:
            asset_type, title, source, path_or_url, tags, notes, status = row
            exists = db.query(Asset).filter(Asset.type == asset_type, Asset.title == title).first()
            if exists:
                continue
            db.add(Asset(
                platform_id=platform_id,
                account_id=account_id,
                approved_by_account_id=account_id,
                title=title,
                type=asset_type,
                source=source,
                path_or_url=path_or_url,
                tags=tags,
                notes=notes,
                status=status,
            ))
            created += 1

        db.commit()
        print(f"seed_assets ok: {created} 条示例（video/image/audio/text/link 各最多 1 条）")
    finally:
        db.close()


if __name__ == "__main__":
    main()
