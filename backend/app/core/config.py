from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    app_name: str = "ContentHub"
    env: str = "dev"

    db_url: str = "sqlite:///./app.db"

    jwt_secret: str = "change-me"
    jwt_alg: str = "HS256"
    access_token_expire_minutes: int = 60 * 24 * 7

    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"

    # Feishu placeholders (v1 can run without)
    feishu_app_id: str | None = None
    feishu_app_secret: str | None = None
    feishu_encrypt_key: str | None = None
    feishu_verification_token: str | None = None

    class Config:
        env_file = ".env"
        case_sensitive = False


settings = Settings()
