from sqlalchemy import ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base


class ContentDraft(Base):
    __tablename__ = "content_drafts"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)

    # who/where to publish
    account_id: Mapped[int] = mapped_column(ForeignKey("accounts.id"), index=True)
    account = relationship("Account")

    # optional source asset
    asset_id: Mapped[int | None] = mapped_column(ForeignKey("assets.id"), nullable=True, index=True)
    asset = relationship("Asset")

    title: Mapped[str] = mapped_column(String(200))
    body: Mapped[str] = mapped_column(Text, default="")
    cover_url: Mapped[str] = mapped_column(String(512), default="")  # 封面
    scheduled_at: Mapped[str] = mapped_column(String(32), default="")  # 定时发布 RFC3339

    # JSON: 各平台专属标题/话题等
    platform_payload: Mapped[str] = mapped_column(Text, default="{}")

    status: Mapped[str] = mapped_column(String(32), default="draft")  # draft/submitted/approved/rejected
    review_note: Mapped[str] = mapped_column(Text, default="")


class DistributionTask(Base):
    __tablename__ = "distribution_tasks"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)

    draft_id: Mapped[int] = mapped_column(ForeignKey("content_drafts.id"), index=True)
    draft = relationship("ContentDraft")

    platform_id: Mapped[int] = mapped_column(ForeignKey("platforms.id"), index=True)
    platform = relationship("Platform")

    account_id: Mapped[int] = mapped_column(ForeignKey("accounts.id"), index=True)
    account = relationship("Account")

    scheduled_at: Mapped[str] = mapped_column(String(32), default="")
    status: Mapped[str] = mapped_column(String(32), default="queued")  # queued/sent/published/failed/cancelled
    error_message: Mapped[str] = mapped_column(Text, default="")
