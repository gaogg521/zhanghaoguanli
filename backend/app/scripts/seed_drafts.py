"""稿件模块 5 条测试数据。

运行: cd backend && ..\\.venv\\Scripts\\python -m app.scripts.seed_drafts
"""

from sqlalchemy.orm import Session

from app.db.session import make_engine, make_session_local
from app.db.migrate import run_sqlite_migrate
from app.core.config import settings
from app.models.content import ContentDraft
from app.models.account import Account

# (title, body, status) - account_id 从库中按顺序取
DRAFT_SAMPLES = [
    ("ROO 新版本预告（YouTube 用）", "本周更新 5v5 匹配优化与新地图，敬请期待。", "draft"),
    ("活动报名开启（小红书 用）", "限时活动报名已开启，前 100 名送限定头像框。", "submitted"),
    ("周末直播预告（抖音 用）", "周六晚 8 点直播间见，福利抽奖不停。", "approved"),
    ("客服公告（公众号 用）", "春节期间客服值班安排请见正文。", "draft"),
    ("版本更新说明（B站 用）", "v2.1 更新内容：平衡性调整与 bug 修复。", "draft"),
]


def main() -> None:
    engine = make_engine(settings.db_url)
    run_sqlite_migrate(engine)
    SessionLocal = make_session_local(engine)
    db: Session = SessionLocal()
    try:
        accounts = db.query(Account).order_by(Account.platform_id, Account.id).all()
        if len(accounts) < 5:
            print("账号不足 5 个，请先运行 seed_v1 或 seed_ro_channels")
            return

        created = 0
        for i, (title, body, status) in enumerate(DRAFT_SAMPLES):
            account = accounts[i % len(accounts)]
            exists = db.query(ContentDraft).filter(
                ContentDraft.account_id == account.id,
                ContentDraft.title == title,
            ).first()
            if exists:
                continue
            db.add(ContentDraft(
                account_id=account.id,
                asset_id=None,
                title=title,
                body=body,
                cover_url="",
                scheduled_at="",
                platform_payload="{}",
                status=status,
                review_note="",
            ))
            created += 1

        db.commit()
        print(f"seed_drafts ok: {created} 条稿件测试数据")
    finally:
        db.close()


if __name__ == "__main__":
    main()
