import uuid
from typing import List, Optional
from pydantic import BaseModel

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.schemas.customer_portal import (
    BusinessSummaryOut,
    BusinessDetailsOut,
    CustomerAppointmentCreate,
    CustomerAppointmentOut,
    TimeSlotOut,
)
from app.services.customer_portal_service import CustomerPortalService

router = APIRouter(prefix="/api/v1/customer-portal", tags=["Customer Portal"])


class CancelPayload(BaseModel):
    reason: Optional[str] = None


@router.get("/businesses", response_model=List[BusinessSummaryOut])
def list_businesses(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return CustomerPortalService(db).list_active_businesses(current_user)


@router.get("/businesses/{business_id}", response_model=BusinessDetailsOut)
def get_business_details(business_id: uuid.UUID, db: Session = Depends(get_db)):
    return CustomerPortalService(db).get_business_details(business_id)


@router.get("/businesses/{business_id}/available-slots", response_model=List[TimeSlotOut])
def get_available_slots(
    business_id: uuid.UUID,
    service_id: uuid.UUID,
    date: str,
    staff_id: Optional[uuid.UUID] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return CustomerPortalService(db).get_available_time_slots(
        business_id=business_id, service_id=service_id, date_str=date, staff_id=staff_id, buffer_minutes=0, current_user=current_user
    )


@router.get("/appointments", response_model=List[CustomerAppointmentOut])
def get_my_appointments(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return CustomerPortalService(db).get_customer_appointments(current_user)


@router.post("/appointments", response_model=CustomerAppointmentOut, status_code=201)
def book_appointment(
    payload: CustomerAppointmentCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return CustomerPortalService(db).book_appointment(current_user, payload)


@router.post("/appointments/{appointment_id}/cancel", response_model=CustomerAppointmentOut)
def cancel_appointment(
    appointment_id: uuid.UUID,
    payload: CancelPayload,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return CustomerPortalService(db).cancel_appointment(current_user, appointment_id, payload.reason)
