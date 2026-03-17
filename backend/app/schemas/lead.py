from pydantic import BaseModel


class LeadBase(BaseModel):
    account_id: int
    platform_id: int
    contact: str = ""
    source: str = ""
    status: str = "new"
    user_info: str = "{}"
    city: str = ""
    leave_time: str = ""
    notes: str = ""


class LeadCreate(LeadBase):
    pass


class LeadUpdate(BaseModel):
    contact: str | None = None
    source: str | None = None
    status: str | None = None
    user_info: str | None = None
    city: str | None = None
    leave_time: str | None = None
    notes: str | None = None


class LeadOut(LeadBase):
    id: int

    class Config:
        from_attributes = True
