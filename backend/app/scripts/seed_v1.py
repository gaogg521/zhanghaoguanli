"""Seed V1 default data.

Run:
  cd app/backend
  ..\..\app\.venv\Scripts\python -m app.scripts.seed_v1
"""

from sqlalchemy.orm import Session

from app.db.session import make_engine, make_session_local
from app.core.config import settings
from app.models.platform import Platform

DEFAULT_PLATFORMS = [
    ("youtube", "YouTube"),
    ("tiktok", "TikTok"),
    ("bilibili", "Bilibili"),
    ("xiaohongshu", "小红书"),
]


def main() -> None:
    engine = make_engine(settings.db_url)
    SessionLocal = make_session_local(engine)
    db: Session = SessionLocal()
    try:
        for key, name in DEFAULT_PLATFORMS:
            exists = db.query(Platform).filter(Platform.key == key).first()
            if not exists:
                db.add(Platform(key=key, name=name))
        db.commit()
        print("seed ok")
    finally:
        db.close()


if __name__ == "__main__":
    main()
