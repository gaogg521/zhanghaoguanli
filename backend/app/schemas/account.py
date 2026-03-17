from pydantic import BaseModel


class AccountBase(BaseModel):
    platform_id: int
    handle: str
    display_name: str = ""
    avatar_url: str = ""
    region: str = "HK"
    language: str = "zh-HK"
    follower_count: int = 0
    certification_type: str = ""
    tags: str = ""
    account_type: str = ""
    bound_ip: str = ""
    bound_device: str = ""
    status: str = "active"
    risk_level: str = "none"
    works_count: int = 0
    views: int = 0
    likes: int = 0
    comments: int = 0
    home_url: str = ""
    notes: str = ""


class AccountCreate(AccountBase):
    pass


class AccountUpdate(BaseModel):
    platform_id: int | None = None
    handle: str | None = None
    display_name: str | None = None
    avatar_url: str | None = None
    region: str | None = None
    language: str | None = None
    follower_count: int | None = None
    certification_type: str | None = None
    tags: str | None = None
    account_type: str | None = None
    bound_ip: str | None = None
    bound_device: str | None = None
    status: str | None = None
    risk_level: str | None = None
    works_count: int | None = None
    views: int | None = None
    likes: int | None = None
    comments: int | None = None
    home_url: str | None = None
    notes: str | None = None


class AccountOut(AccountBase):
    id: int

    class Config:
        from_attributes = True
