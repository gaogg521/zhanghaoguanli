from pydantic import BaseModel


class AssetBase(BaseModel):
    platform_id: int | None = None
    account_id: int | None = None
    approved_by_account_id: int | None = None
    title: str
    type: str = "video"
    source: str = "local"
    path_or_url: str
    tags: str = ""
    notes: str = ""
    status: str = "ready"


class AssetCreate(AssetBase):
    pass


class AssetUpdate(BaseModel):
    platform_id: int | None = None
    account_id: int | None = None
    approved_by_account_id: int | None = None
    title: str | None = None
    type: str | None = None
    source: str | None = None
    path_or_url: str | None = None
    tags: str | None = None
    notes: str | None = None
    status: str | None = None


class AssetOut(AssetBase):
    id: int

    class Config:
        from_attributes = True
