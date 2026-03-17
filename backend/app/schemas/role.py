from pydantic import BaseModel


class RoleBase(BaseModel):
    name: str
    display_name: str = ""
    data_scope: str = "self"  # all/team/self
    permissions: str = "[]"


class RoleCreate(RoleBase):
    pass


class RoleUpdate(BaseModel):
    display_name: str | None = None
    data_scope: str | None = None
    permissions: str | None = None


class RoleOut(RoleBase):
    id: int

    class Config:
        from_attributes = True
