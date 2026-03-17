"""RO 系列游戏官方/半官方阵地：平台与账号（含链接），并写入模拟监测数据。

游戏：RO 仙境传说 / ROO 爱如初见 等。不爬取真实网站，仅填充合理模拟数据。
运行: cd backend && ..\\.venv\\Scripts\\python -m app.scripts.seed_ro_channels
"""

import random
from datetime import datetime, timedelta

from sqlalchemy.orm import Session

from app.db.session import make_engine, make_session_local
from app.db.migrate import run_sqlite_migrate
from app.core.config import settings
from app.models.platform import Platform
from app.models.account import Account
from app.models.account_metric import AccountMetric

# 平台 (key, name, owner, purpose)
RO_PLATFORMS = [
    ("ro_website", "官网（预约页）", "运营组", "预约、活动落地页"),
    ("ro_youtube", "YouTube", "运营组-海外", "RO 官方频道"),
    ("ro_tiktok", "TikTok", "运营组-海外", "短视频、品牌"),
    ("ro_discord", "Discord", "运营组-海外", "社区、讨论"),
    ("ro_facebook", "Facebook", "运营组-海外", "多区粉丝页"),
    ("ro_naver", "Naver KR", "运营组-韩国", "韩国玩家社区"),
    ("ro_line", "LINE", "运营组-亚洲", "繁中/泰区社群"),
    ("ro_bahamut", "巴哈姆特", "运营组-台湾", "台湾讨论区"),
]

# 账号： (platform_key, handle, display_name, home_url, region, language)
RO_ACCOUNTS = [
    ("ro_website", "官网预约", "ROO 爱如初见 预约页", "https://roocasia.com/event/pre-register", "HK", "zh-HK"),
    ("ro_youtube", "@RagnarokOriginClassic", "Ragnarok Origin Classic", "https://www.youtube.com/@RagnarokOriginClassic", "US", "en"),
    ("ro_tiktok", "@ragnarokoriginclassic", "Ragnarok Origin Classic", "https://www.tiktok.com/@ragnarokoriginclassic", "US", "en"),
    ("ro_discord", "RO Origin Classic", "Discord 官方服务器", "https://discord.com/invite/EnbRyjURZz", "US", "en"),
    ("ro_facebook", "RagnarokOriginClassicEN", "RO Origin Classic EN", "https://www.facebook.com/RagnarokOriginClassicEN", "US", "en"),
    ("ro_facebook", "RagnarokOriginClassicHMT", "RO Origin Classic 繁中", "https://www.facebook.com/RagnarokOriginClassicHMT", "TW", "zh-TW"),
    ("ro_facebook", "RagnarokOriginClassicID", "RO Origin Classic ID", "https://www.facebook.com/RagnarokOriginClassicID", "ID", "id"),
    ("ro_facebook", "RagnarokOriginClassicTH", "RO Origin Classic TH", "https://www.facebook.com/RagnarokOriginClassicTH", "TH", "th"),
    ("ro_facebook", "RagnarokOriginClassicKR", "RO Origin Classic KR", "https://www.facebook.com/RagnarokOriginClassicKR", "KR", "ko"),
    ("ro_naver", "Ragnarok_Origin_Classic_Korean", "RO Origin Classic 韩服", "https://game.naver.com/lounge/Ragnarok_Origin_Classic_Korean/board", "KR", "ko"),
    ("ro_line", "LINE繁中", "ROO 爱如初见 LINE 繁中", "https://line.me/ti/g2/MN3guq3xL3aw9H0xWZqT3lYZlS2UfOma51GfNg", "TW", "zh-TW"),
    ("ro_line", "LINE_TH", "RO Origin Classic LINE TH", "https://line.me/ti/g2/yqbLkuFaJYJVGoh1IiseNGNsx6HMixRFaU7z8w", "TH", "th"),
    ("ro_bahamut", "巴哈RO版", "RO 仙境传说 哈拉版", "https://forum.gamer.com.tw/A.php?bsn=84500", "TW", "zh-TW"),
]


def _vary(base: int, spread: float = 0.35, rng: random.Random | None = None) -> int:
    r = rng or random
    low = max(0, int(base * (1 - spread)))
    high = int(base * (1 + spread))
    return r.randint(low, high) if high > low else base


def main() -> None:
    engine = make_engine(settings.db_url)
    run_sqlite_migrate(engine)
    SessionLocal = make_session_local(engine)
    db: Session = SessionLocal()
    try:
        key_to_platform: dict[str, Platform] = {}
        for key, name, owner, purpose in RO_PLATFORMS:
            p = db.query(Platform).filter(Platform.key == key).first()
            if not p:
                p = Platform(key=key, name=name, owner=owner, purpose=purpose)
                db.add(p)
                db.flush()
            else:
                p.name = name
                p.owner = owner
                p.purpose = purpose
            key_to_platform[key] = p
        db.commit()

        created_accounts: list[Account] = []
        for platform_key, handle, display_name, home_url, region, language in RO_ACCOUNTS:
            plat = key_to_platform.get(platform_key)
            if not plat:
                continue
            exists = db.query(Account).filter(
                Account.platform_id == plat.id,
                Account.handle == handle,
            ).first()
            if exists:
                continue
            acc = Account(
                platform_id=plat.id,
                handle=handle,
                display_name=display_name,
                home_url=home_url,
                region=region,
                language=language,
                follower_count=random.randint(5000, 120000),
                certification_type="企业",
                tags="RO,仙境传说,官方,游戏",
                notes=f"RO 系列官方/半官方阵地 - {display_name}",
                status="active",
            )
            db.add(acc)
        db.commit()

        # 为所有 RO 相关账号生成近期监测数据（含 在线观看人数、历史总观看人数）
        all_ro_accounts = []
        for plat in key_to_platform.values():
            all_ro_accounts.extend(db.query(Account).filter(Account.platform_id == plat.id).all())

        today = datetime.now().date()
        days = 14
        rng = random.Random(42)
        created_metrics = 0
        for acc in all_ro_accounts:
            for d in range(days):
                dt = today - timedelta(days=d)
                date_str = dt.strftime("%Y-%m-%d")
                if db.query(AccountMetric).filter(
                    AccountMetric.account_id == acc.id,
                    AccountMetric.date == date_str,
                ).first():
                    continue
                scale = 0.7 + (acc.id % 10) / 50 + rng.uniform(0, 0.2)
                trend = 1.0 + (days - d) / days * 0.2
                db.add(AccountMetric(
                    account_id=acc.id,
                    date=date_str,
                    followers_new=_vary(int(60 * scale), 0.5, rng),
                    posts_count=_vary(int(2 * scale), 0.6, rng),
                    plays=_vary(int(15000 * scale * trend), 0.4, rng),
                    likes=_vary(int(900 * scale), 0.5, rng),
                    comments=_vary(int(140 * scale), 0.5, rng),
                    shares=_vary(int(70 * scale), 0.5, rng),
                    live_sessions=_vary(int(1200 * scale), 0.45, rng),       # 在线观看人数
                    live_viewers=_vary(int(1200 * scale), 0.45, rng),
                    live_sales_amount=_vary(int(280000 * scale * trend), 0.35, rng),  # 历史总观看人数
                    live_sales_count=_vary(int(20 * scale), 0.5, rng),
                    topic_participation=_vary(int(6 * scale), 0.5, rng),
                    topic_exposure=_vary(int(3500 * scale), 0.4, rng),
                    leads_count=_vary(int(12 * scale), 0.5, rng),
                ))
                created_metrics += 1
        db.commit()
        print(f"seed_ro_channels ok: {len(key_to_platform)} platforms, {len(all_ro_accounts)} accounts, {created_metrics} metric rows")
    finally:
        db.close()


if __name__ == "__main__":
    main()
