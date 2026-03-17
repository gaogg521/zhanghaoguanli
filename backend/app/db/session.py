from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, DeclarativeBase


class Base(DeclarativeBase):
    pass


def make_engine(db_url: str):
    connect_args = {}
    if db_url.startswith("sqlite"):
        connect_args = {"check_same_thread": False}
    # MySQL：启用 pool_pre_ping 避免使用到已断开的连接
    if "mysql" in db_url:
        return create_engine(
            db_url,
            echo=False,
            future=True,
            connect_args=connect_args,
            pool_pre_ping=True,
        )
    return create_engine(db_url, echo=False, future=True, connect_args=connect_args)


def make_session_local(engine):
    return sessionmaker(autoflush=False, autocommit=False, bind=engine)
