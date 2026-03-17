"""爆款作品分析页 (/social/viral) 所用表。"""
from sqlalchemy import Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.db.session import Base


class ViralWork(Base):
    __tablename__ = "viral_works"
    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    rank: Mapped[int] = mapped_column(Integer, default=0)
    title: Mapped[str] = mapped_column(String(256))
    author: Mapped[str] = mapped_column(String(120), default="")
    platform: Mapped[str] = mapped_column(String(64), default="")
    plays: Mapped[str] = mapped_column(String(32), default="")
    likes: Mapped[str] = mapped_column(String(32), default="")
    comments: Mapped[str] = mapped_column(String(32), default="")
    rate: Mapped[str] = mapped_column(String(32), default="")
    fans: Mapped[str] = mapped_column(String(32), default="")
    video_url: Mapped[str] = mapped_column(String(512), default="")
    sort_order: Mapped[int] = mapped_column(Integer, default=0)


class ScriptCard(Base):
    __tablename__ = "script_cards"
    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    title: Mapped[str] = mapped_column(String(120))
    type: Mapped[str] = mapped_column(String(64), default="")
    platforms: Mapped[str] = mapped_column(String(256), default="")
    steps_json: Mapped[str] = mapped_column(Text, default="[]")  # JSON array of strings
    play_range: Mapped[str] = mapped_column(String(64), default="")
    rate_range: Mapped[str] = mapped_column(String(64), default="")
    potential: Mapped[str] = mapped_column(String(32), default="")
    potential_color: Mapped[str] = mapped_column(String(32), default="default")  # success|processing|warning
    sort_order: Mapped[int] = mapped_column(Integer, default=0)


class ScriptLib(Base):
    __tablename__ = "script_lib"
    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(120))
    type: Mapped[str] = mapped_column(String(64), default="")
    platforms: Mapped[str] = mapped_column(String(256), default="")
    date: Mapped[str] = mapped_column(String(20), default="")  # YYYY-MM-DD
    sort_order: Mapped[int] = mapped_column(Integer, default=0)
