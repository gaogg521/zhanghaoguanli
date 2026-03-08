from sqlalchemy import ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base


class Asset(Base):
    __tablename__ = "assets"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)

    platform_id: Mapped[int | None] = mapped_column(ForeignKey("platforms.id"), nullable=True, index=True)
    platform = relationship("Platform")

    title: Mapped[str] = mapped_column(String(200))
    type: Mapped[str] = mapped_column(String(32), default="video")  # video/image/audio/text/link
    source: Mapped[str] = mapped_column(String(32), default="local")  # local/link

    path_or_url: Mapped[str] = mapped_column(String(1024))
    tags: Mapped[str] = mapped_column(String(512), default="")  # comma separated
    notes: Mapped[str] = mapped_column(Text, default="")

    status: Mapped[str] = mapped_column(String(32), default="ready")  # ready/used/archived
