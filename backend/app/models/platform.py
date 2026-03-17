from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.session import Base


class Platform(Base):
    __tablename__ = "platforms"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    key: Mapped[str] = mapped_column(String(64), unique=True, index=True)  # e.g. youtube
    name: Mapped[str] = mapped_column(String(120))  # display name

    # 使用人、用途
    owner: Mapped[str] = mapped_column(String(120), default="")  # 使用人
    purpose: Mapped[str] = mapped_column(String(512), default="")  # 用途

    # UI-only placeholder columns (non-sensitive). These are for showing default login hints
    # on the platform list page; real credentials should live in a separate secrets store.
    default_username: Mapped[str | None] = mapped_column(String(120), nullable=True)
    default_password: Mapped[str | None] = mapped_column(String(120), nullable=True)
