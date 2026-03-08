from pydantic import BaseModel


class AccountBase(BaseModel):
    platform_id: int
    handle: str
    display_name: str = ""
    region: str = "HK"
    language: str = "zh-HK"
    home_url: str = ""
    notes: str = ""
    status: str = "active"


class AccountCreate(AccountBase):
    pass


class AccountUpdate(BaseModel):
    platform_id: int | None = None
    handle: str | None = None
    display_name: str | None = None
    region: str | None = None
    language: str | None = None
    home_url: str | None = None
    notes: str | None = None
    status: str | None = None


class AccountOut(AccountBase):
    id: int

    class Config:
        from_attributes = True
