import uuid
from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field

from app.utils.enums import StaffLiveStatus, QueueStatus


class CallNextRequest(BaseModel):
    staff_id: Optional[uuid.UUID] = Field(None, description="Optional staff ID to call next token for")


class StaffStatusUpdate(BaseModel):
    status: StaffLiveStatus = Field(..., description="Staff live status")
    delay_minutes: int = Field(0, ge=0, description="Delay in minutes if staff is running behind")
    note: Optional[str] = Field(None, max_length=255, description="Optional status note")


class TokenItemOut(BaseModel):
    appointment_id: uuid.UUID
    token_number: int
    customer_id: uuid.UUID
    customer_name: str
    service_name: str
    staff_id: Optional[uuid.UUID] = None
    staff_name: Optional[str] = None
    queue_status: QueueStatus
    checked_in_at: datetime
    served_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class StaffStatusOut(BaseModel):
    staff_id: uuid.UUID
    staff_name: str
    position: Optional[str] = None
    current_status: StaffLiveStatus
    delay_minutes: int
    status_note: Optional[str] = None
    status_updated_at: datetime

    class Config:
        from_attributes = True


class LiveQueueOut(BaseModel):
    business_id: uuid.UUID
    business_name: str
    current_token: Optional[int] = Field(None, description="Currently serving token number")
    next_token: Optional[int] = Field(None, description="Next waiting token number")
    waiting_count: int = Field(0, description="Count of waiting patients today")
    avg_consultation_minutes: int = Field(15, description="Rolling average consultation time in minutes")
    queue_speed: str = Field("Normal", description="Current queue status/speed metric")
    staff_statuses: List[StaffStatusOut]
    queue_list: List[TokenItemOut]


class CustomerPositionOut(BaseModel):
    appointment_id: uuid.UUID
    token_number: Optional[int] = None
    queue_status: QueueStatus
    my_position: int = Field(0, description="Number of waiting tokens ahead of customer")
    estimated_wait_minutes: int = Field(0, description="Estimated wait time in minutes")
    currently_serving_token: Optional[int] = None
    staff_name: Optional[str] = None
    staff_status: StaffLiveStatus = StaffLiveStatus.NOT_STARTED
    delay_minutes: int = 0
    status_note: Optional[str] = None
    all_staff_statuses: Optional[List[StaffStatusOut]] = None


class NotificationPreferenceRequest(BaseModel):
    wants_notification: bool = Field(True, description="Opt-in to notifications when turn is near")


class NotificationPreferenceOut(BaseModel):
    customer_id: uuid.UUID
    business_id: uuid.UUID
    wants_notification: bool
    message: str
