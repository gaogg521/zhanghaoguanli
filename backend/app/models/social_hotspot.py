"""社媒热点分析页 (/social/hotspots) 所用表。"""
from sqlalchemy import Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.db.session import Base


class HotspotPlatformStat(Base):
    __tablename__ = "hotspot_platform_stats"
    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    key: Mapped[str] = mapped_column(String(64), index=True)
    label: Mapped[str] = mapped_column(String(120))
    count: Mapped[int] = mapped_column(Integer, default=0)
    sort_order: Mapped[int] = mapped_column(Integer, default=0)


class HotspotTrend(Base):
    __tablename__ = "hotspot_trends"
    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    date: Mapped[str] = mapped_column(String(20))  # e.g. 1.1, 2026-03-01
    works: Mapped[int] = mapped_column(Integer, default=0)
    plays: Mapped[int] = mapped_column(Integer, default=0)
    interact: Mapped[int] = mapped_column(Integer, default=0)
    fans: Mapped[int] = mapped_column(Integer, default=0)
    sort_order: Mapped[int] = mapped_column(Integer, default=0)


class HotspotSummary(Base):
    __tablename__ = "hotspot_summaries"
    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    title: Mapped[str] = mapped_column(String(64))
    value: Mapped[str] = mapped_column(String(32))
    change_val: Mapped[str] = mapped_column(String(32), default="")
    is_up: Mapped[bool] = mapped_column(default=True)
    sort_order: Mapped[int] = mapped_column(Integer, default=0)


class HotspotTopic(Base):
    __tablename__ = "hotspot_topics"
    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(120))
    value: Mapped[int] = mapped_column(Integer, default=0)
    trend: Mapped[str] = mapped_column(String(16), default="up")  # up | down
    sort_order: Mapped[int] = mapped_column(Integer, default=0)


class HotspotBgm(Base):
    __tablename__ = "hotspot_bgms"
    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(120))
    value: Mapped[int] = mapped_column(Integer, default=0)
    trend: Mapped[str] = mapped_column(String(16), default="up")
    sort_order: Mapped[int] = mapped_column(Integer, default=0)


class HotspotContentType(Base):
    __tablename__ = "hotspot_content_types"
    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(64))
    value: Mapped[int] = mapped_column(Integer, default=0)  # 百分比
    sort_order: Mapped[int] = mapped_column(Integer, default=0)


class HotspotRankItem(Base):
    __tablename__ = "hotspot_rank_items"
    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    rank: Mapped[int] = mapped_column(Integer, default=0)
    title: Mapped[str] = mapped_column(String(256))
    tag: Mapped[str] = mapped_column(String(64), default="")
    plays: Mapped[str] = mapped_column(String(32), default="")
    interact: Mapped[str] = mapped_column(String(32), default="")
    comments: Mapped[str] = mapped_column(String(32), default="")
    likes: Mapped[str] = mapped_column(String(32), default="")
    shares: Mapped[str] = mapped_column(String(32), default="")
    fav: Mapped[str] = mapped_column(String(32), default="")
    sort_order: Mapped[int] = mapped_column(Integer, default=0)
