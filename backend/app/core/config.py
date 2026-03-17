import os
from pydantic_settings import BaseSettings


def _default_db_url() -> str:
    """优先使用环境变量 DB_URL 或 DATABASE_URL（如 MySQL）；未设置时使用 backend 目录下 SQLite app.db。"""
    if os.getenv("DB_URL"):
        return os.environ["DB_URL"]
    if os.getenv("DATABASE_URL"):
        return os.environ["DATABASE_URL"]
    # __file__ = backend/app/core/config.py -> backend_dir = backend
    backend_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    return f"sqlite:///{os.path.join(backend_dir, 'app.db').replace(os.sep, '/')}"


class Settings(BaseSettings):
    app_name: str = "多平台的账户和内容管理系统"
    env: str = "dev"

    db_url: str = _default_db_url()

    jwt_secret: str = "change-me"
    jwt_alg: str = "HS256"
    access_token_expire_minutes: int = 60 * 24 * 7

    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"

    # YouTube Data API v3，用于拉取 KOL 频道最新真实数据。支持多 Key 逗号分隔，一个失败自动换下一个
    youtube_api_key: str | None = None
    youtube_api_keys: str = ""  # 逗号分隔的多个 Key，优先于 youtube_api_key

    # Feishu placeholders (v1 can run without)
    feishu_app_id: str | None = None
    feishu_app_secret: str | None = None
    feishu_encrypt_key: str | None = None
    feishu_verification_token: str | None = None

    class Config:
        env_file = ".env"
        case_sensitive = False

    def get_youtube_api_keys(self) -> list[str]:
        """返回可用的 YouTube API Key 列表（多 Key 时按配置顺序，失败自动换下一个）。"""
        keys: list[str] = []
        if self.youtube_api_keys:
            keys = [k.strip() for k in self.youtube_api_keys.split(",") if k.strip()]
        if not keys and self.youtube_api_key:
            keys = [self.youtube_api_key]
        return keys


settings = Settings()
