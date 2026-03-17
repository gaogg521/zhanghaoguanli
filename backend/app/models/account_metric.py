"""数据回收：账号日维度运营数据（骨架）。"""
from sqlalchemy import ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base


class AccountMetric(Base):
    __tablename__ = "account_metrics"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    account_id: Mapped[int] = mapped_column(ForeignKey("accounts.id"), index=True)
    account = relationship("Account")
    date: Mapped[str] = mapped_column(String(10), index=True)  # YYYY-MM-DD

    followers_new: Mapped[int] = mapped_column(Integer, default=0)
    posts_count: Mapped[int] = mapped_column(Integer, default=0)
    plays: Mapped[int] = mapped_column(Integer, default=0)
    likes: Mapped[int] = mapped_column(Integer, default=0)
    comments: Mapped[int] = mapped_column(Integer, default=0)
    shares: Mapped[int] = mapped_column(Integer, default=0)
    live_sessions: Mapped[int] = mapped_column(Integer, default=0)
    live_viewers: Mapped[int] = mapped_column(Integer, default=0)
    live_sales_amount: Mapped[int] = mapped_column(Integer, default=0)
    live_sales_count: Mapped[int] = mapped_column(Integer, default=0)
    topic_participation: Mapped[int] = mapped_column(Integer, default=0)
    topic_exposure: Mapped[int] = mapped_column(Integer, default=0)
    leads_count: Mapped[int] = mapped_column(Integer, default=0)
    extra: Mapped[str] = mapped_column(String(2048), default="{}")  # JSON 扩展
