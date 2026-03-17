"""Seed V1 default data（平台含使用人、用途）.

Run:
  cd app/backend
  ..\..\app\.venv\Scripts\python -m app.scripts.seed_v1
"""

from sqlalchemy.orm import Session

from app.db.session import make_engine, make_session_local
from app.db.migrate import run_sqlite_migrate
from app.core.config import settings
from app.models.platform import Platform
from app.models.account import Account

# (key, name, owner 使用人, purpose 用途)
DEFAULT_PLATFORMS = [
    ("youtube", "YouTube", "运营组-海外", "海外短视频、品牌曝光"),
    ("tiktok", "TikTok", "运营组-海外", "海外短视频、带货"),
    ("x", "X", "品牌组", "品牌发声、热点跟进"),
    ("douyin", "抖音", "运营组-国内", "短视频、直播、带货"),
    ("kuaishou", "快手", "运营组-国内", "短视频、老铁经济"),
    ("xiaohongshu", "小红书", "内容组", "种草、测评、品牌种草"),
    ("wechat_channel", "视频号", "内容组", "短视频、直播、私域引流"),
    ("wechat_mp", "公众号", "内容组", "图文推文、品牌宣传"),
    ("bilibili", "B站", "内容组", "长视频、UP主合作"),
]


def main() -> None:
    engine = make_engine(settings.db_url)
    run_sqlite_migrate(engine)  # 先补齐缺失列（如 owner, purpose）
    SessionLocal = make_session_local(engine)
    db: Session = SessionLocal()
    try:
        for key, name, owner, purpose in DEFAULT_PLATFORMS:
            exists = db.query(Platform).filter(Platform.key == key).first()
            if not exists:
                db.add(Platform(key=key, name=name, owner=owner, purpose=purpose))
            else:
                exists.owner = owner
                exists.purpose = purpose
        db.commit()

        # 每个平台下各创建一个测试账号，所有字段填满
        platform_list = db.query(Platform).order_by(Platform.id).all()
        for p in platform_list:
            has_account = db.query(Account).filter(Account.platform_id == p.id).first()
            if has_account:
                continue
            handle = f"@{p.key}_official"
            display_name = f"{p.name}官方号"
            region = "HK" if p.key in ("youtube", "tiktok", "x") else "CN"
            language = "en" if p.key in ("youtube", "tiktok", "x") else "zh-CN"
            db.add(Account(
                platform_id=p.id,
                handle=handle,
                display_name=display_name,
                region=region,
                language=language,
                follower_count=12800,
                certification_type="企业" if p.key in ("wechat_mp", "bilibili") else "个人",
                tags="官方,品牌,测试",
                home_url=f"https://example.com/{p.key}/official",
                notes=f"【测试数据】{p.name} 平台下的示例账号，用于功能验证。",
                status="active",
            ))
        db.commit()
        print("seed ok (platforms + accounts)")
    finally:
        db.close()


if __name__ == "__main__":
    main()
