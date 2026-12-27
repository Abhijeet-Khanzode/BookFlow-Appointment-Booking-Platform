import uuid
from datetime import datetime
from typing import Optional, Dict, Any, List

from pydantic import BaseModel, EmailStr, ConfigDict, Field

from app.schemas.user import UserOut


class StaffCreate(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=150)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)
    phone: Optional[str] = Field(None, max_length=30)
    position: Optional[str] = Field(None, max_length=150)
    assigned_service_ids: Optional[List[uuid.UUID]] = None


class StaffUpdate(BaseModel):
    position: Optional[str] = Field(None, max_length=150)
    is_active: Optional[bool] = None
    working_hours: Optional[Dict[str, Any]] = None
    assigned_service_ids: Optional[List[uuid.UUID]] = None


class StaffOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    business_id: uuid.UUID
    position: Optional[str] = None
    is_active: bool
    working_hours: Dict[str, Any]
    user: UserOut
    created_at: datetime
