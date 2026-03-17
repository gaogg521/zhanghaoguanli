from pydantic import BaseModel


class PlatformBase(BaseModel):
    key: str
    name: str
    owner: str = ""  # 使用人
    purpose: str = ""  # 用途
    default_username: str | None = None
    default_password: str | None = None


class PlatformCreate(PlatformBase):
    pass


class PlatformUpdate(BaseModel):
    key: str | None = None
    name: str | None = None
    owner: str | None = None
    purpose: str | None = None
    default_username: str | None = None
    default_password: str | None = None


class PlatformOut(PlatformBase):
    id: int

    class Config:
        from_attributes = True
