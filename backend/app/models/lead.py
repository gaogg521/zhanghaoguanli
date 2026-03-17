"""线索（骨架）。"""
from sqlalchemy import ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base


class Lead(Base):
    __tablename__ = "leads"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    account_id: Mapped[int] = mapped_column(ForeignKey("accounts.id"), index=True)
    account = relationship("Account")
    platform_id: Mapped[int] = mapped_column(ForeignKey("platforms.id"), index=True)
    platform = relationship("Platform")

    contact: Mapped[str] = mapped_column(String(320), default="")
    source: Mapped[str] = mapped_column(String(64), default="")  # dm/live/comment/homepage
    status: Mapped[str] = mapped_column(String(32), default="new")  # new/contacted/converted
    user_info: Mapped[str] = mapped_column(Text, default="{}")  # JSON: 昵称、城市、留资时间等
    city: Mapped[str] = mapped_column(String(64), default="")
    leave_time: Mapped[str] = mapped_column(String(32), default="")  # 留资时间
    notes: Mapped[str] = mapped_column(Text, default="")
