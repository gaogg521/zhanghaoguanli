from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

import os
import traceback

from app.core.config import settings
from app.core.security import hash_password
from app.db.session import make_engine, make_session_local
from app.db.session import Base
from app.db.migrate import run_sqlite_migrate

# Import models so SQLAlchemy metadata is populated
from app import models  # noqa: F401
from app.models.user import User

from app.routers.root import router as root_router
from app.routers.health import router as health_router
from app.routers.auth import router as auth_router
from app.routers.platforms import router as platforms_router
from app.routers.accounts import router as accounts_router
from app.routers.assets import router as assets_router
from app.routers.tasks import router as tasks_router
from app.routers.content_drafts import router as content_drafts_router
from app.routers.distribution_tasks import router as distribution_tasks_router
from app.routers.metrics import router as metrics_router
from app.routers.leads import router as leads_router
from app.routers.kpi import router as kpi_router
from app.routers.roles import router as roles_router
from app.routers.dashboard import router as dashboard_router
from app.routers.brands import router as brands_router
from app.routers.social import router as social_router


def create_app() -> FastAPI:
    app = FastAPI(title=settings.app_name)

    @app.exception_handler(Exception)
    def _catch_all(request: Request, exc: Exception):
        """开发环境下 500 返回具体错误信息，便于排查；同时打印到控制台。"""
        tb = traceback.format_exc()
        import sys
        print(f"[500] {request.method} {request.url.path}", file=sys.stderr)
        print(tb, file=sys.stderr)
        if settings.env == "dev":
            return JSONResponse(
                status_code=500,
                content={"detail": str(exc), "traceback": tb.split("\n")},
            )
        return JSONResponse(status_code=500, content={"detail": "Internal server error"})

    origins = [o.strip() for o in settings.cors_origins.split(",") if o.strip()]
    app.add_middleware(
        CORSMiddleware,
        allow_origins=origins or ["*"],
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["*"],
        expose_headers=["*"],
    )

    # Ensure tables exist (simple bootstrap; Alembic recommended for real use)
    engine = make_engine(settings.db_url)
    Base.metadata.create_all(bind=engine)
    # 旧库补齐缺失列，避免 500
    run_sqlite_migrate(engine)

    # 让所有请求都用这份 engine/session，避免 deps 里另一份 engine 连不到数据源导致 500
    from app.db import deps as db_deps
    db_deps._engine = engine
    db_deps._SessionLocal = make_session_local(engine)
    if "sqlite" in settings.db_url:
        _path = settings.db_url.replace("sqlite:///", "").replace("/", os.sep)
        print(f"[DB] 数据源: {_path}", flush=True)
    else:
        # MySQL 等
        print(f"[DB] 数据源: {settings.db_url.split('@')[-1].split('?')[0]}", flush=True)

    # 若默认管理员账号不存在则创建，便于使用页面上提示的默认账号登录
    SessionLocal = make_session_local(engine)
    with SessionLocal() as db:
        default_email = os.getenv("ADMIN_EMAIL", "admin@example.com").strip().lower()
        if not db.query(User).filter(User.email == default_email).first():
            name = os.getenv("ADMIN_NAME", "Admin")
            password = os.getenv("ADMIN_PASSWORD", "admin123")
            role = os.getenv("ADMIN_ROLE", "admin")
            db.add(User(
                email=default_email,
                name=name,
                role=role,
                password_hash=hash_password(password),
            ))
            db.commit()

    # 请求时使用同一 engine/session，避免 deps 里另一份 engine 导致 500
    app.state.db_engine = engine
    app.state.db_session_factory = SessionLocal

    app.include_router(root_router)
    app.include_router(health_router)
    app.include_router(auth_router)
    app.include_router(platforms_router)
    app.include_router(accounts_router)
    app.include_router(assets_router)
    app.include_router(tasks_router)
    app.include_router(content_drafts_router)
    app.include_router(distribution_tasks_router)
    app.include_router(metrics_router)
    app.include_router(leads_router)
    app.include_router(kpi_router)
    app.include_router(roles_router)
    app.include_router(dashboard_router)
    app.include_router(brands_router)
    app.include_router(social_router)

    return app


app = create_app()
