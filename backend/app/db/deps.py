from collections.abc import Generator
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.session import make_engine, make_session_local

# 与 main.py 使用同一 db_url（绝对路径），保证连到同一库
_engine = make_engine(settings.db_url)
_SessionLocal = make_session_local(_engine)


def get_db() -> Generator[Session, None, None]:
    db = _SessionLocal()
    try:
        yield db
    finally:
        db.close()
