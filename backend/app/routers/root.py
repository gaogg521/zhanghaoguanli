from fastapi import APIRouter

router = APIRouter()


@router.get("/")
def root():
    return {
        "name": "ContentHub API",
        "docs": "/docs",
        "health": "/health",
    }
