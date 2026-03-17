from pydantic import BaseModel


class AccountMetricBase(BaseModel):
    account_id: int
    date: str  # YYYY-MM-DD
    followers_new: int = 0
    posts_count: int = 0
    plays: int = 0
    likes: int = 0
    comments: int = 0
    shares: int = 0
    live_sessions: int = 0
    live_viewers: int = 0
    live_sales_amount: int = 0
    live_sales_count: int = 0
    topic_participation: int = 0
    topic_exposure: int = 0
    leads_count: int = 0
    extra: str = "{}"


class AccountMetricCreate(AccountMetricBase):
    pass


class AccountMetricUpdate(BaseModel):
    followers_new: int | None = None
    posts_count: int | None = None
    plays: int | None = None
    likes: int | None = None
    comments: int | None = None
    shares: int | None = None
    live_sessions: int | None = None
    live_viewers: int | None = None
    live_sales_amount: int | None = None
    live_sales_count: int | None = None
    topic_participation: int | None = None
    topic_exposure: int | None = None
    leads_count: int | None = None
    extra: str | None = None


class AccountMetricOut(AccountMetricBase):
    id: int

    class Config:
        from_attributes = True
