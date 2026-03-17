from pydantic import BaseModel


class KpiTaskBase(BaseModel):
    assignee_id: int
    metric_type: str  # followers/posts/sales/leads
    target_value: int = 0
    period_start: str  # YYYY-MM-DD
    period_end: str
    status: str = "active"
    completed_value: int = 0


class KpiTaskCreate(KpiTaskBase):
    pass


class KpiTaskUpdate(BaseModel):
    metric_type: str | None = None
    target_value: int | None = None
    period_start: str | None = None
    period_end: str | None = None
    status: str | None = None
    completed_value: int | None = None


class KpiTaskOut(KpiTaskBase):
    id: int

    class Config:
        from_attributes = True
