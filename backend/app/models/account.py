from sqlalchemy import ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base


class Account(Base):
    __tablename__ = "accounts"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)

    platform_id: Mapped[int] = mapped_column(ForeignKey("platforms.id"), index=True)
    platform = relationship("Platform")

    handle: Mapped[str] = mapped_column(String(120), index=True)  # @xxx
    display_name: Mapped[str] = mapped_column(String(120), default="")
    avatar_url: Mapped[str] = mapped_column(String(512), default="")  # 账号头像
    region: Mapped[str] = mapped_column(String(32), default="HK")
    language: Mapped[str] = mapped_column(String(32), default="zh-HK")

    follower_count: Mapped[int] = mapped_column(Integer, default=0)  # 粉丝总数
    certification_type: Mapped[str] = mapped_column(String(64), default="")  # 认证类型
    tags: Mapped[str] = mapped_column(String(512), default="")  # 账号标签，逗号分隔
    account_type: Mapped[str] = mapped_column(String(32), default="")  # 账号类型：官方/矩阵号/个人等

    # 绑定与风险（社媒管理）
    bound_ip: Mapped[str] = mapped_column(String(64), default="")  # 绑定IP
    bound_device: Mapped[str] = mapped_column(String(120), default="")  # 绑定设备
    status: Mapped[str] = mapped_column(String(32), default="active")  # active=正常 / risk=风险 / banned=封禁 / paused=暂停
    risk_level: Mapped[str] = mapped_column(String(16), default="none")  # none/low/medium/high 风险等级

    # 内容汇总数据（与思维导图一致）
    works_count: Mapped[int] = mapped_column(Integer, default=0)  # 发布作品数
    views: Mapped[int] = mapped_column(Integer, default=0)  # 观看量
    likes: Mapped[int] = mapped_column(Integer, default=0)  # 点赞量
    comments: Mapped[int] = mapped_column(Integer, default=0)  # 评论量

    home_url: Mapped[str] = mapped_column(String(512), default="")
    notes: Mapped[str] = mapped_column(Text, default="")
