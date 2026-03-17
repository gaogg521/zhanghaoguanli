from sqlalchemy import ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base


class Asset(Base):
    __tablename__ = "assets"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)

    platform_id: Mapped[int | None] = mapped_column(ForeignKey("platforms.id"), nullable=True, index=True)
    platform = relationship("Platform")

    # 关联账户：发起人、审批人
    account_id: Mapped[int | None] = mapped_column(ForeignKey("accounts.id"), nullable=True, index=True)
    account = relationship("Account", foreign_keys=[account_id])
    approved_by_account_id: Mapped[int | None] = mapped_column(ForeignKey("accounts.id"), nullable=True, index=True)
    approved_by_account = relationship("Account", foreign_keys=[approved_by_account_id])

    title: Mapped[str] = mapped_column(String(200))
    type: Mapped[str] = mapped_column(String(32), default="video")  # video/image/audio/text/link
    source: Mapped[str] = mapped_column(String(32), default="local")  # local/link

    path_or_url: Mapped[str] = mapped_column(String(1024))
    tags: Mapped[str] = mapped_column(String(512), default="")  # comma separated
    notes: Mapped[str] = mapped_column(Text, default="")

    status: Mapped[str] = mapped_column(String(32), default="ready")  # ready/used/archived 发布状态
