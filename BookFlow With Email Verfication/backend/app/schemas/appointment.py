import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.utils.enums import AppointmentStatus
"""  Schema represent api request and response. 
    Schema is used to validate the data coming from the client.
    Schema is also used to validate the data going from the server to the client.

"""

class AppointmentCreate(BaseModel):
    customer_id: uuid.UUID
    staff_id: Optional[uuid.UUID] = None
    service_id: uuid.UUID
    start_time: datetime
    notes: Optional[str] = None

    @model_validator(mode="after")
    def validate_start_time(self):
        if self.start_time.tzinfo is not None:
            self.start_time = self.start_time.replace(tzinfo=None)
        return self


class AppointmentReschedule(BaseModel):
    start_time: datetime
    staff_id: Optional[uuid.UUID] = None

    @model_validator(mode="after")
    def strip_tz(self):
        if self.start_time.tzinfo is not None:
            self.start_time = self.start_time.replace(tzinfo=None)
        return self


class AppointmentCancel(BaseModel):
    cancellation_reason: Optional[str] = Field(None, max_length=500)


class AppointmentStatusUpdate(BaseModel):
    status: AppointmentStatus


class AppointmentUpdateNotes(BaseModel):
    notes: Optional[str] = None


class AppointmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    business_id: uuid.UUID
    customer_id: uuid.UUID
    staff_id: Optional[uuid.UUID] = None
    service_id: Optional[uuid.UUID] = None
    start_time: datetime
    end_time: datetime
    status: AppointmentStatus
    token_number: Optional[int] = None
    queue_status: Optional[str] = None
    notes: Optional[str] = None
    cancellation_reason: Optional[str] = None
    created_at: datetime
    customer_name: Optional[str] = None
    staff_name: Optional[str] = None
    service_name: Optional[str] = None


class AppointmentDetailOut(AppointmentOut):
    pass
