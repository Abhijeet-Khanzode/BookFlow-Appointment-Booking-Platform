import uuid
from typing import Optional

from fastapi import APIRouter, Depends, Query, Body
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import require_roles, get_current_business, get_current_user
from app.models.business import Business
from app.models.user import User
from app.schemas.queue import (
    CallNextRequest,
    StaffStatusUpdate,
    TokenItemOut,
    StaffStatusOut,
    LiveQueueOut,
    CustomerPositionOut,
    NotificationPreferenceRequest,
    NotificationPreferenceOut,
)
from app.services.queue_service import QueueService
from app.utils.enums import UserRole

router = APIRouter(prefix="/api/v1/queue", tags=["Live Queue & Token Track"])

owner_or_staff = require_roles(UserRole.BUSINESS_OWNER, UserRole.STAFF)


@router.post("/check-in/{appointment_id}", response_model=TokenItemOut, dependencies=[Depends(owner_or_staff)])
def check_in(
    appointment_id: uuid.UUID,
    business: Business = Depends(get_current_business),
    db: Session = Depends(get_db),
):
    """Check in a booked appointment for today and assign next sequential token number."""
    return QueueService(db).check_in(business, appointment_id)


@router.post("/call-next", response_model=TokenItemOut, dependencies=[Depends(owner_or_staff)])
def call_next(
    payload: Optional[CallNextRequest] = Body(None),
    business: Business = Depends(get_current_business),
    db: Session = Depends(get_db),
):
    """Call the next waiting token for a staff member or business."""
    staff_id = payload.staff_id if payload else None
    return QueueService(db).call_next(business, staff_id=staff_id)


@router.post("/{appointment_id}/start", response_model=TokenItemOut, dependencies=[Depends(owner_or_staff)])
def start_serving(
    appointment_id: uuid.UUID,
    business: Business = Depends(get_current_business),
    db: Session = Depends(get_db),
):
    """Mark a token as currently being served (IN_PROGRESS)."""
    return QueueService(db).start_serving(business, appointment_id)


@router.post("/{appointment_id}/complete", response_model=TokenItemOut, dependencies=[Depends(owner_or_staff)])
def complete_serving(
    appointment_id: uuid.UUID,
    business: Business = Depends(get_current_business),
    db: Session = Depends(get_db),
):
    """Mark a token as DONE and update rolling average consultation time."""
    return QueueService(db).complete_serving(business, appointment_id)


@router.post("/{appointment_id}/skip", response_model=TokenItemOut, dependencies=[Depends(owner_or_staff)])
def skip_token(
    appointment_id: uuid.UUID,
    business: Business = Depends(get_current_business),
    db: Session = Depends(get_db),
):
    """Mark a token as SKIPPED (e.g. no-show at turn)."""
    return QueueService(db).skip(business, appointment_id)


@router.patch("/staff/{staff_id}/status", response_model=StaffStatusOut, dependencies=[Depends(owner_or_staff)])
def update_staff_status(
    staff_id: uuid.UUID,
    payload: StaffStatusUpdate,
    business: Business = Depends(get_current_business),
    db: Session = Depends(get_db),
):
    """Update staff live status, delay minutes, and note (Available/Delayed/On Break/Offline)."""
    return QueueService(db).update_staff_status(
        business, staff_id, payload.status, payload.delay_minutes, payload.note
    )


@router.get("/live", response_model=LiveQueueOut, dependencies=[Depends(owner_or_staff)])
def get_live_queue(
    business: Business = Depends(get_current_business),
    db: Session = Depends(get_db),
):
    """Get complete live queue state for business owner / staff dashboard (used for polling)."""
    return QueueService(db).get_live_queue(business)


@router.get("/my-position/{appointment_id}", response_model=CustomerPositionOut)
def get_my_position(
    appointment_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Customer view — read own token position and estimated wait without exposing other customer names."""
    return QueueService(db).get_my_position(current_user, appointment_id)


@router.post("/notifications/{customer_id}", response_model=NotificationPreferenceOut)
def set_notification_preference(
    customer_id: uuid.UUID,
    business_id: uuid.UUID = Query(...),
    payload: NotificationPreferenceRequest = Body(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Stub opt-in toggle for turn notifications (saves preference, ready for SMS/push provider)."""
    return QueueService(db).set_notification_preference(customer_id, business_id, payload.wants_notification)
