"""绩效/考核任务（骨架）。"""
from sqlalchemy import ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base


class KpiTask(Base):
    __tablename__ = "kpi_tasks"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    assignee_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    assignee = relationship("User")

    metric_type: Mapped[str] = mapped_column(String(64))  # followers/posts/sales/leads
    target_value: Mapped[int] = mapped_column(Integer, default=0)
    period_start: Mapped[str] = mapped_column(String(10))  # YYYY-MM-DD
    period_end: Mapped[str] = mapped_column(String(10))  # YYYY-MM-DD
    status: Mapped[str] = mapped_column(String(32), default="active")  # active/completed/cancelled
    completed_value: Mapped[int] = mapped_column(Integer, default=0)
