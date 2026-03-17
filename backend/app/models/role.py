"""角色与权限（数据权限+功能权限）。"""
from sqlalchemy import String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.db.session import Base


class Role(Base):
    __tablename__ = "roles"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(64), unique=True, index=True)  # super_admin/team_admin/ops
    display_name: Mapped[str] = mapped_column(String(120), default="")

    # 数据权限: all / team / self
    data_scope: Mapped[str] = mapped_column(String(32), default="self")
    # 功能权限 JSON: ["dashboard","accounts","export","drafts","publish","leads","kpi",...]
    permissions: Mapped[str] = mapped_column(Text, default="[]")
