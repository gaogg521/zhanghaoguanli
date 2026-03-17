from fastapi import APIRouter

router = APIRouter()


@router.get("/")
def root():
    return {
        "name": "多平台的账户和内容管理系统 API",
        "docs": "/docs",
        "health": "/health",
    }
