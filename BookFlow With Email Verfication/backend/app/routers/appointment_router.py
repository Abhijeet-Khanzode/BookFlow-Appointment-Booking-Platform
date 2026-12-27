import uuid
from datetime import datetime
from typing import List, Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import require_roles, get_current_business
from app.models.business import Business
from app.schemas.appointment import (
    AppointmentCreate,
    AppointmentOut,
    AppointmentReschedule,
    AppointmentCancel,
    AppointmentStatusUpdate,
    AppointmentUpdateNotes,
)
from app.services.appointment_service import AppointmentService
from app.utils.enums import AppointmentStatus, UserRole

router = APIRouter(prefix="/api/v1/appointments", tags=["Appointments"])

owner_or_staff = require_roles(UserRole.BUSINESS_OWNER, UserRole.STAFF)


@router.post("", response_model=AppointmentOut, status_code=201, dependencies=[Depends(owner_or_staff)])
def create_appointment(
    payload: AppointmentCreate, business: Business = Depends(get_current_business), db: Session = Depends(get_db)
):
    return AppointmentService(db).create_appointment(business, payload)


@router.get("", response_model=List[AppointmentOut], dependencies=[Depends(owner_or_staff)])
def list_appointments(
    status: Optional[AppointmentStatus] = Query(None),
    start: Optional[datetime] = Query(None),
    end: Optional[datetime] = Query(None),
    business: Business = Depends(get_current_business),
    db: Session = Depends(get_db),
):
    return AppointmentService(db).list_appointments(business, status=status, start=start, end=end)


@router.get("/{appointment_id}", response_model=AppointmentOut, dependencies=[Depends(owner_or_staff)])
def get_appointment(
    appointment_id: uuid.UUID, business: Business = Depends(get_current_business), db: Session = Depends(get_db)
):
    return AppointmentService(db).get_appointment_or_404(business, appointment_id)


@router.post("/{appointment_id}/reschedule", response_model=AppointmentOut, dependencies=[Depends(owner_or_staff)])
def reschedule_appointment(
    appointment_id: uuid.UUID,
    payload: AppointmentReschedule,
    business: Business = Depends(get_current_business),
    db: Session = Depends(get_db),
):
    return AppointmentService(db).reschedule_appointment(business, appointment_id, payload)


@router.post("/{appointment_id}/cancel", response_model=AppointmentOut, dependencies=[Depends(owner_or_staff)])
def cancel_appointment(
    appointment_id: uuid.UUID,
    payload: AppointmentCancel,
    business: Business = Depends(get_current_business),
    db: Session = Depends(get_db),
):
    return AppointmentService(db).cancel_appointment(business, appointment_id, payload)


@router.patch("/{appointment_id}/status", response_model=AppointmentOut, dependencies=[Depends(owner_or_staff)])
def update_status(
    appointment_id: uuid.UUID,
    payload: AppointmentStatusUpdate,
    business: Business = Depends(get_current_business),
    db: Session = Depends(get_db),
):
    return AppointmentService(db).update_status(business, appointment_id, payload)


@router.patch("/{appointment_id}/notes", response_model=AppointmentOut, dependencies=[Depends(owner_or_staff)])
def update_notes(
    appointment_id: uuid.UUID,
    payload: AppointmentUpdateNotes,
    business: Business = Depends(get_current_business),
    db: Session = Depends(get_db),
):
    return AppointmentService(db).update_notes(business, appointment_id, payload)
