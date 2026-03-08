from sqlalchemy import ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base


class Account(Base):
    __tablename__ = "accounts"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)

    platform_id: Mapped[int] = mapped_column(ForeignKey("platforms.id"), index=True)
    platform = relationship("Platform")

    handle: Mapped[str] = mapped_column(String(120), index=True)  # @xxx
    display_name: Mapped[str] = mapped_column(String(120), default="")
    region: Mapped[str] = mapped_column(String(32), default="HK")
    language: Mapped[str] = mapped_column(String(32), default="zh-HK")

    home_url: Mapped[str] = mapped_column(String(512), default="")
    notes: Mapped[str] = mapped_column(Text, default="")

    status: Mapped[str] = mapped_column(String(32), default="active")  # active/paused/archived
