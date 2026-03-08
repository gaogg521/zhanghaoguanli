from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.db.session import make_engine
from app.db.session import Base

# Import models so SQLAlchemy metadata is populated
from app import models  # noqa: F401

from app.routers.root import router as root_router
from app.routers.health import router as health_router
from app.routers.auth import router as auth_router
from app.routers.platforms import router as platforms_router
from app.routers.accounts import router as accounts_router
from app.routers.assets import router as assets_router
from app.routers.tasks import router as tasks_router
from app.routers.content_drafts import router as content_drafts_router
from app.routers.distribution_tasks import router as distribution_tasks_router


def create_app() -> FastAPI:
    app = FastAPI(title=settings.app_name)

    origins = [o.strip() for o in settings.cors_origins.split(",") if o.strip()]
    app.add_middleware(
        CORSMiddleware,
        allow_origins=origins or ["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Ensure tables exist (simple bootstrap; Alembic recommended for real use)
    engine = make_engine(settings.db_url)
    Base.metadata.create_all(bind=engine)

    app.include_router(root_router)
    app.include_router(health_router)
    app.include_router(auth_router)
    app.include_router(platforms_router)
    app.include_router(accounts_router)
    app.include_router(assets_router)
    app.include_router(tasks_router)
    app.include_router(content_drafts_router)
    app.include_router(distribution_tasks_router)

    return app


app = create_app()
