import uuid
from datetime import datetime
from typing import Optional, Dict, Any

from pydantic import BaseModel, EmailStr, ConfigDict, Field

from app.utils.enums import BusinessType


class WorkingHoursDay(BaseModel):
    open: str = "09:00"
    close: str = "18:00"
    closed: bool = False


class BusinessBase(BaseModel):
    name: str = Field(..., min_length=2, max_length=200)
    tagline: Optional[str] = Field(None, max_length=255)
    business_type: BusinessType = BusinessType.OTHER
    address: Optional[str] = Field(None, max_length=500)
    phone: Optional[str] = Field(None, max_length=30)
    email: Optional[EmailStr] = None
    timezone: str = "UTC"


class BusinessCreate(BusinessBase):
    pass


class BusinessUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=200)
    tagline: Optional[str] = Field(None, max_length=255)
    business_type: Optional[BusinessType] = None
    address: Optional[str] = Field(None, max_length=500)
    phone: Optional[str] = Field(None, max_length=30)
    email: Optional[EmailStr] = None
    timezone: Optional[str] = None
    logo_url: Optional[str] = None
    working_hours: Optional[Dict[str, Any]] = None
    default_appointment_duration: Optional[int] = Field(None, ge=5, le=480)
    booking_buffer_minutes: Optional[int] = Field(None, ge=0, le=240)


class BusinessOut(BusinessBase):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    owner_id: uuid.UUID
    logo_url: Optional[str] = None
    working_hours: Dict[str, Any]
    default_appointment_duration: int
    booking_buffer_minutes: int
    created_at: datetime
