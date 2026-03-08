from pydantic import BaseModel


class PublishTaskBase(BaseModel):
    account_id: int
    asset_id: int | None = None
    title: str
    description: str = ""
    scheduled_at: str = ""
    status: str = "draft"


class PublishTaskCreate(PublishTaskBase):
    pass


class PublishTaskUpdate(BaseModel):
    account_id: int | None = None
    asset_id: int | None = None
    title: str | None = None
    description: str | None = None
    scheduled_at: str | None = None
    status: str | None = None


class PublishTaskOut(PublishTaskBase):
    id: int
    retry_count: int
    error_message: str

    class Config:
        from_attributes = True
