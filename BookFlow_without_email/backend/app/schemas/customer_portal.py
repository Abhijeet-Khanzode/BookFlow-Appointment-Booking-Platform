import uuid
from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, Field

from app.schemas.service import ServiceOut
from app.schemas.staff import StaffOut
from app.utils.enums import AppointmentStatus


class BusinessSummaryOut(BaseModel):
    id: uuid.UUID
    name: str
    tagline: Optional[str] = None
    business_type: str
    address: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    working_hours: Optional[dict] = None
    services: List[ServiceOut] = []


class BusinessDetailsOut(BusinessSummaryOut):
    staff: List[StaffOut] = []


class CustomerAppointmentCreate(BaseModel):
    business_id: uuid.UUID
    service_id: uuid.UUID
    staff_id: Optional[uuid.UUID] = None
    start_time: datetime
    notes: Optional[str] = Field(None, max_length=500)


class CustomerAppointmentOut(BaseModel):
    id: uuid.UUID
    business_id: uuid.UUID
    business_name: str
    service_name: Optional[str] = None
    staff_name: Optional[str] = None
    start_time: datetime
    end_time: datetime
    status: AppointmentStatus
    notes: Optional[str] = None
    cancellation_reason: Optional[str] = None
    created_at: datetime


class TimeSlotOut(BaseModel):
    start_time: datetime
    end_time: datetime
    display_time: str
    display_end_time: str
    available: bool
