"""为数据监测页填充漂亮模拟数据：每个账号最近 21 天日维度数据。

Run:
  cd app/backend
  ..\\.venv\\Scripts\\python -m app.scripts.seed_metrics
"""

import random
from datetime import datetime, timedelta

from sqlalchemy.orm import Session

from app.db.session import make_engine, make_session_local
from app.db.migrate import run_sqlite_migrate
from app.core.config import settings
from app.models.account import Account
from app.models.account_metric import AccountMetric


def _vary(base: int, spread: float = 0.4, rng: random.Random | None = None) -> int:
    """在 base 附近波动，让数据更自然。"""
    rand = rng if rng is not None else random
    low = max(0, int(base * (1 - spread)))
    high = int(base * (1 + spread))
    return rand.randint(low, high) if high > low else base


def main() -> None:
    engine = make_engine(settings.db_url)
    run_sqlite_migrate(engine)
    SessionLocal = make_session_local(engine)
    db: Session = SessionLocal()
    try:
        accounts = db.query(Account).order_by(Account.id).all()
        if not accounts:
            print("no accounts, run seed_v1 first")
            return

        today = datetime.now().date()
        days = 21
        created = 0

        for acc in accounts:
            # 每个账号用 id 做随机种子，保证同一账号多天数据风格一致
            rng = random.Random(acc.id)

            for d in range(days):
                dt = today - timedelta(days=d)
                date_str = dt.strftime("%Y-%m-%d")

                existing = db.query(AccountMetric).filter(
                    AccountMetric.account_id == acc.id,
                    AccountMetric.date == date_str,
                ).first()
                if existing:
                    continue

                # 基础量级：账号 id 越大略提高一点，并加随机
                scale = 0.8 + (acc.id % 5) * 0.15 + rng.uniform(0, 0.3)
                # 近期略高一点（模拟增长）
                trend = 1.0 + (days - d) / days * 0.25

                followers_new = _vary(int(80 * scale * trend), 0.5, rng)
                posts_count = _vary(int(3 * scale), 0.6, rng)
                plays = _vary(int(12000 * scale * trend), 0.45, rng)
                likes = _vary(int(800 * scale * trend), 0.5, rng)
                comments = _vary(int(120 * scale), 0.6, rng)
                shares = _vary(int(60 * scale), 0.6, rng)

                # 游戏行业：在线观看人数（峰值）、历史总观看人数（累计）
                online_viewers_peak = _vary(int(800 * scale), 0.5, rng)
                total_views_cumul = _vary(int(120000 * scale * trend), 0.4, rng)
                live_sessions = online_viewers_peak  # 存为「在线观看人数」
                live_viewers = online_viewers_peak
                live_sales_amount = total_views_cumul  # 存为「历史总观看人数」
                live_sales_count = _vary(int(15 * scale), 0.5, rng)

                topic_participation = _vary(int(5 * scale), 0.7, rng)
                topic_exposure = _vary(int(2000 * scale), 0.5, rng)
                leads_count = _vary(int(8 * scale), 0.6, rng)

                db.add(AccountMetric(
                    account_id=acc.id,
                    date=date_str,
                    followers_new=followers_new,
                    posts_count=posts_count,
                    plays=plays,
                    likes=likes,
                    comments=comments,
                    shares=shares,
                    live_sessions=live_sessions,
                    live_viewers=live_viewers,
                    live_sales_amount=live_sales_amount,
                    live_sales_count=live_sales_count,
                    topic_participation=topic_participation,
                    topic_exposure=topic_exposure,
                    leads_count=leads_count,
                ))
                created += 1

        db.commit()
        print(f"seed_metrics ok: {created} rows (last {days} days, {len(accounts)} accounts)")
    finally:
        db.close()


if __name__ == "__main__":
    main()
