"""频道视频列表本地缓存，避免每次打开详情都请求 YouTube API。"""
from datetime import datetime
from sqlalchemy import DateTime, ForeignKey, Integer, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base


class ChannelVideosCache(Base):
    __tablename__ = "channel_videos_cache"

    account_id: Mapped[int] = mapped_column(ForeignKey("accounts.id"), primary_key=True)
    cached_at: Mapped[datetime] = mapped_column(DateTime, nullable=False)
    videos_json: Mapped[str] = mapped_column(Text, default="[]")  # JSON 数组

    account = relationship("Account", backref="channel_videos_cache")
