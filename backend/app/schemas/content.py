from pydantic import BaseModel


class ContentDraftBase(BaseModel):
    account_id: int
    asset_id: int | None = None
    title: str
    body: str = ""
    cover_url: str = ""
    scheduled_at: str = ""
    platform_payload: str = "{}"


class ContentDraftCreate(ContentDraftBase):
    pass


class ContentDraftUpdate(BaseModel):
    account_id: int | None = None
    asset_id: int | None = None
    title: str | None = None
    body: str | None = None
    cover_url: str | None = None
    scheduled_at: str | None = None
    platform_payload: str | None = None
    status: str | None = None
    review_note: str | None = None


class ContentDraftOut(ContentDraftBase):
    id: int
    status: str
    review_note: str

    class Config:
        from_attributes = True


class ReviewAction(BaseModel):
    action: str  # submit/approve/reject
    note: str = ""


class DistributionTaskBase(BaseModel):
    draft_id: int
    platform_id: int
    account_id: int
    scheduled_at: str = ""


class DistributionTaskCreate(DistributionTaskBase):
    pass


class DistributionTaskUpdate(BaseModel):
    scheduled_at: str | None = None
    status: str | None = None
    error_message: str | None = None


class DistributionTaskOut(DistributionTaskBase):
    id: int
    status: str
    error_message: str

    class Config:
        from_attributes = True
