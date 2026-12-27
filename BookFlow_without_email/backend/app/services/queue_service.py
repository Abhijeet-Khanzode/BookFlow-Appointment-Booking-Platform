import uuid
from datetime import datetime, date, timedelta
from typing import Optional, List
from sqlalchemy.orm import Session

from app.models.business import Business
from app.models.staff import Staff
from app.models.appointment import Appointment
from app.models.customer import Customer
from app.models.user import User
from app.models.notification_preference import NotificationPreference
from app.repositories.queue_repository import QueueRepository
from app.repositories.appointment_repository import AppointmentRepository
from app.repositories.staff_repository import StaffRepository
from app.schemas.queue import (
    TokenItemOut,
    StaffStatusOut,
    LiveQueueOut,
    CustomerPositionOut,
    NotificationPreferenceOut,
)
from app.utils.enums import QueueStatus, StaffLiveStatus, AppointmentStatus
from app.utils.exceptions import NotFoundException, BadRequestException, ForbiddenException


class QueueService:
    def __init__(self, db: Session):
        self.db = db
        self.queue_repo = QueueRepository(db)
        self.appointment_repo = AppointmentRepository(db)
        self.staff_repo = StaffRepository(db)

    def _to_token_item(self, appt: Appointment) -> TokenItemOut:
        """Helper method to format an Appointment object into a clean TokenItemOut schema."""
        customer_name = appt.customer.full_name if appt.customer else "Guest Customer"
        service_name = appt.service.name if appt.service else "General Service"
        staff_name = appt.staff.user.full_name if (appt.staff and appt.staff.user) else None

        return TokenItemOut(
            appointment_id=appt.id,
            token_number=appt.token_number or 0,
            customer_id=appt.customer_id,
            customer_name=customer_name,
            service_name=service_name,
            staff_id=appt.staff_id,
            staff_name=staff_name,
            queue_status=appt.queue_status or QueueStatus.WAITING,
            checked_in_at=appt.checked_in_at or appt.start_time,
            served_at=appt.served_at,
        )

    def check_in(self, business: Business, appointment_id: uuid.UUID) -> TokenItemOut:
        """Assign next sequential daily token number (#1, #2...) and set queue status to WAITING."""
        appt = self.appointment_repo.get(appointment_id)
        if not appt or appt.business_id != business.id:
            raise NotFoundException("Appointment not found for this business")

        if appt.status in (AppointmentStatus.COMPLETED, AppointmentStatus.CANCELLED):
            raise BadRequestException("Cannot check in a completed or cancelled appointment")

        if appt.token_number is not None:
            return self._to_token_item(appt)  # Already checked in

        next_token = self.queue_repo.get_next_token_number_for_today(business.id)
        appt.token_number = next_token
        appt.queue_status = QueueStatus.WAITING
        appt.checked_in_at = datetime.utcnow()

        self.db.commit()
        self.db.refresh(appt)
        return self._to_token_item(appt)

    def call_next(self, business: Business, staff_id: Optional[uuid.UUID] = None) -> TokenItemOut:
        """Call the next waiting token in line for a staff member and update queue status to CALLED."""
        waiting_tokens = self.queue_repo.get_waiting_tokens(business.id, staff_id=staff_id)
        if not waiting_tokens:
            raise BadRequestException("No patients currently waiting in the queue")

        next_appt = waiting_tokens[0]
        next_appt.queue_status = QueueStatus.CALLED
        if staff_id and not next_appt.staff_id:
            next_appt.staff_id = staff_id

        # Update staff status if inactive
        if staff_id:
            st = self.staff_repo.get(staff_id)
            if st and st.current_status in (StaffLiveStatus.NOT_STARTED, StaffLiveStatus.OFFLINE):
                st.current_status = StaffLiveStatus.AVAILABLE
                st.status_updated_at = datetime.utcnow()

        self.db.commit()
        self.db.refresh(next_appt)
        return self._to_token_item(next_appt)

    def start_serving(self, business: Business, appointment_id: uuid.UUID) -> TokenItemOut:
        """Mark appointment token as IN_PROGRESS when consultation begins."""
        appt = self.appointment_repo.get(appointment_id)
        if not appt or appt.business_id != business.id:
            raise NotFoundException("Appointment not found")

        appt.queue_status = QueueStatus.IN_PROGRESS
        appt.served_at = datetime.utcnow()

        self.db.commit()
        self.db.refresh(appt)
        return self._to_token_item(appt)

    def complete_serving(self, business: Business, appointment_id: uuid.UUID) -> TokenItemOut:
        """Mark appointment token as DONE and set appointment status to COMPLETED."""
        appt = self.appointment_repo.get(appointment_id)
        if not appt or appt.business_id != business.id:
            raise NotFoundException("Appointment not found")

        appt.queue_status = QueueStatus.DONE
        appt.status = AppointmentStatus.COMPLETED
        appt.updated_at = datetime.utcnow()

        self.db.commit()
        self.db.refresh(appt)
        return self._to_token_item(appt)

    def skip(self, business: Business, appointment_id: uuid.UUID) -> TokenItemOut:
        """Mark appointment token as SKIPPED for absent walk-ins and cancel appointment with reason."""
        appt = self.appointment_repo.get(appointment_id)
        if not appt or appt.business_id != business.id:
            raise NotFoundException("Appointment not found")

        appt.queue_status = QueueStatus.SKIPPED
        appt.status = AppointmentStatus.CANCELLED
        appt.cancellation_reason = "Skipped by business desk — Customer was absent or did not visit when turn was called"
        appt.updated_at = datetime.utcnow()

        self.db.commit()
        self.db.refresh(appt)
        return self._to_token_item(appt)

    def update_staff_status(
        self,
        business: Business,
        staff_id: uuid.UUID,
        status: StaffLiveStatus,
        delay_minutes: int = 0,
        note: Optional[str] = None,
    ) -> StaffStatusOut:
        """Update live status (Available/On Break/Offline/Delayed), delay minutes, and note for a staff member."""
        st = self.staff_repo.get(staff_id)
        if not st or st.business_id != business.id:
            raise NotFoundException("Staff member not found")

        st.current_status = status
        st.delay_minutes = max(0, delay_minutes)
        st.status_note = note
        st.status_updated_at = datetime.utcnow()

        self.db.commit()
        self.db.refresh(st)

        return StaffStatusOut(
            staff_id=st.id,
            staff_name=st.user.full_name if st.user else "Staff Member",
            position=st.position,
            current_status=st.current_status,
            delay_minutes=st.delay_minutes,
            status_note=st.status_note,
            status_updated_at=st.status_updated_at,
        )

    def get_live_queue(self, business: Business) -> LiveQueueOut:
        """Fetch complete live queue state, currently serving token, waiting count, and staff statuses for business dashboard."""
        today_checked_in = self.queue_repo.get_today_checked_in_tokens(business.id)
        waiting_tokens = [t for t in today_checked_in if t.queue_status == QueueStatus.WAITING]
        in_prog_or_called = [t for t in today_checked_in if t.queue_status in (QueueStatus.IN_PROGRESS, QueueStatus.CALLED)]

        current_token = in_prog_or_called[0].token_number if in_prog_or_called else None
        next_token = waiting_tokens[0].token_number if waiting_tokens else None
        avg_consult = self.queue_repo.compute_avg_consultation_minutes(business.id)

        all_staff = self.staff_repo.list_by_business(business.id)
        staff_statuses = [
            StaffStatusOut(
                staff_id=st.id,
                staff_name=st.user.full_name if st.user else "Staff",
                position=st.position,
                current_status=st.current_status or StaffLiveStatus.NOT_STARTED,
                delay_minutes=st.delay_minutes or 0,
                status_note=st.status_note,
                status_updated_at=st.status_updated_at or datetime.utcnow(),
            )
            for st in all_staff
            if st.is_active
        ]

        total_delay = max([st.delay_minutes for st in all_staff if st.is_active] + [0])
        if total_delay > 15:
            queue_speed = f"Delayed (+{total_delay}m)"
        elif len(waiting_tokens) > 8:
            queue_speed = "Heavy Volume"
        else:
            queue_speed = "Normal"

        queue_list = [self._to_token_item(a) for a in today_checked_in]

        return LiveQueueOut(
            business_id=business.id,
            business_name=business.name,
            current_token=current_token,
            next_token=next_token,
            waiting_count=len(waiting_tokens),
            avg_consultation_minutes=avg_consult,
            queue_speed=queue_speed,
            staff_statuses=staff_statuses,
            queue_list=queue_list,
        )

    def get_my_position(self, current_user: User, appointment_id: uuid.UUID) -> CustomerPositionOut:
        """Compute customer's live token position, waiting count ahead, estimated wait time, and staff statuses."""
        appt = self.appointment_repo.get(appointment_id)
        if not appt:
            raise NotFoundException("Appointment not found")

        # Verify customer ownership
        cust = appt.customer
        if not cust or (cust.user_id != current_user.id and cust.email != current_user.email):
            raise ForbiddenException("You can only view your own token position")

        all_staff = self.staff_repo.list_by_business(appt.business_id)
        for st in all_staff:
            try:
                self.db.refresh(st)
            except Exception:
                pass

        if appt.staff:
            try:
                self.db.refresh(appt.staff)
            except Exception:
                pass

        all_staff_statuses = [
            StaffStatusOut(
                staff_id=st.id,
                staff_name=st.user.full_name if (st.user and st.user.full_name) else (st.position or "Staff Member"),
                position=st.position,
                current_status=st.current_status or StaffLiveStatus.NOT_STARTED,
                delay_minutes=st.delay_minutes or 0,
                status_note=st.status_note,
                status_updated_at=st.status_updated_at or datetime.utcnow(),
            )
            for st in all_staff
            if st.is_active
        ]

        if appt.token_number is None or appt.queue_status in (QueueStatus.DONE, QueueStatus.SKIPPED):
            return CustomerPositionOut(
                appointment_id=appt.id,
                token_number=appt.token_number,
                queue_status=appt.queue_status or QueueStatus.WAITING,
                my_position=0,
                estimated_wait_minutes=0,
                currently_serving_token=None,
                staff_name=appt.staff.user.full_name if (appt.staff and appt.staff.user) else None,
                all_staff_statuses=all_staff_statuses,
            )

        today_tokens = self.queue_repo.get_today_checked_in_tokens(appt.business_id)
        waiting_ahead = [
            t for t in today_tokens
            if t.queue_status == QueueStatus.WAITING and t.token_number < appt.token_number
        ]
        my_pos = len(waiting_ahead)

        avg_consult = self.queue_repo.compute_avg_consultation_minutes(appt.business_id)
        staff_delay = appt.staff.delay_minutes if appt.staff else 0
        est_wait = (my_pos * avg_consult) + staff_delay

        currently_serving = self.queue_repo.get_currently_serving_appointment(appt.business_id, appt.staff_id)

        return CustomerPositionOut(
            appointment_id=appt.id,
            token_number=appt.token_number,
            queue_status=appt.queue_status,
            my_position=my_pos,
            estimated_wait_minutes=est_wait,
            currently_serving_token=currently_serving.token_number if currently_serving else None,
            staff_name=appt.staff.user.full_name if (appt.staff and appt.staff.user) else None,
            staff_status=appt.staff.current_status if appt.staff else StaffLiveStatus.NOT_STARTED,
            delay_minutes=staff_delay,
            status_note=appt.staff.status_note if appt.staff else None,
            all_staff_statuses=all_staff_statuses,
        )

    def set_notification_preference(
        self, customer_id: uuid.UUID, business_id: uuid.UUID, wants_notification: bool
    ) -> NotificationPreferenceOut:
        """Save customer's turn alert notification opt-in preference."""
        pref = self.queue_repo.get_notification_preference(customer_id, business_id)
        if not pref:
            pref = NotificationPreference(
                customer_id=customer_id,
                business_id=business_id,
                wants_notification=wants_notification,
            )
        else:
            pref.wants_notification = wants_notification
            pref.updated_at = datetime.utcnow()

        self.queue_repo.save_notification_preference(pref)

        msg = "Notification preferences saved successfully" if wants_notification else "Notifications muted"
        return NotificationPreferenceOut(
            customer_id=customer_id,
            business_id=business_id,
            wants_notification=wants_notification,
            message=msg,
        )
