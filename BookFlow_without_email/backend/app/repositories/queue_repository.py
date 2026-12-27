import uuid
from datetime import datetime, date, timedelta
from typing import List, Optional
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.appointment import Appointment
from app.models.notification_preference import NotificationPreference
from app.utils.enums import QueueStatus, AppointmentStatus


class QueueRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_next_token_number_for_today(self, business_id: uuid.UUID) -> int:
        today_start = datetime.combine(date.today(), datetime.min.time())
        today_end = today_start + timedelta(days=1)

        max_token = (
            self.db.query(func.max(Appointment.token_number))
            .filter(
                Appointment.business_id == business_id,
                Appointment.token_number.isnot(None),
                Appointment.start_time >= today_start - timedelta(hours=12),
                Appointment.start_time <= today_end + timedelta(hours=12),
            )
            .scalar()
        )
        return (max_token or 0) + 1

    def get_today_checked_in_tokens(self, business_id: uuid.UUID) -> List[Appointment]:
        today_start = datetime.combine(date.today(), datetime.min.time()) - timedelta(days=1)
        today_end = datetime.combine(date.today(), datetime.max.time()) + timedelta(days=1)

        return (
            self.db.query(Appointment)
            .filter(
                Appointment.business_id == business_id,
                Appointment.token_number.isnot(None),
                (
                    Appointment.queue_status.in_([QueueStatus.WAITING, QueueStatus.CALLED, QueueStatus.IN_PROGRESS])
                    | (
                        (Appointment.start_time >= today_start) & (Appointment.start_time <= today_end)
                    )
                    | (
                        (Appointment.checked_in_at >= today_start) & (Appointment.checked_in_at <= today_end)
                    )
                )
            )
            .order_by(Appointment.token_number.asc())
            .all()
        )

    def get_waiting_tokens(self, business_id: uuid.UUID, staff_id: Optional[uuid.UUID] = None) -> List[Appointment]:
        query = self.db.query(Appointment).filter(
            Appointment.business_id == business_id,
            Appointment.token_number.isnot(None),
            Appointment.queue_status == QueueStatus.WAITING,
        )
        if staff_id:
            query = query.filter((Appointment.staff_id == staff_id) | (Appointment.staff_id.is_(None)))
        return query.order_by(Appointment.token_number.asc()).all()

    def get_currently_serving_appointment(
        self, business_id: uuid.UUID, staff_id: Optional[uuid.UUID] = None
    ) -> Optional[Appointment]:
        query = self.db.query(Appointment).filter(
            Appointment.business_id == business_id,
            Appointment.token_number.isnot(None),
            Appointment.queue_status.in_([QueueStatus.IN_PROGRESS, QueueStatus.CALLED]),
        )
        if staff_id:
            query = query.filter(Appointment.staff_id == staff_id)

        # Prioritize IN_PROGRESS over CALLED
        in_progress = query.filter(Appointment.queue_status == QueueStatus.IN_PROGRESS).first()
        if in_progress:
            return in_progress
        return query.filter(Appointment.queue_status == QueueStatus.CALLED).first()

    def compute_avg_consultation_minutes(self, business_id: uuid.UUID) -> int:
        today_start = datetime.combine(date.today(), datetime.min.time()) - timedelta(hours=12)
        today_end = datetime.combine(date.today(), datetime.max.time()) + timedelta(hours=12)

        done_appts = (
            self.db.query(Appointment)
            .filter(
                Appointment.business_id == business_id,
                Appointment.queue_status == QueueStatus.DONE,
                Appointment.served_at.isnot(None),
                Appointment.start_time >= today_start,
                Appointment.start_time <= today_end,
            )
            .all()
        )

        if not done_appts:
            return 15  # Default consultation estimate

        durations = []
        for appt in done_appts:
            end_t = appt.updated_at or datetime.utcnow()
            dur = (end_t - appt.served_at).total_seconds() / 60.0
            if 1 <= dur <= 180:  # Reasonable sanity filter
                durations.append(dur)

        if not durations:
            return 15

        return max(1, int(round(sum(durations) / len(durations))))

    def get_notification_preference(
        self, customer_id: uuid.UUID, business_id: uuid.UUID
    ) -> Optional[NotificationPreference]:
        return (
            self.db.query(NotificationPreference)
            .filter(
                NotificationPreference.customer_id == customer_id,
                NotificationPreference.business_id == business_id,
            )
            .first()
        )

    def save_notification_preference(self, preference: NotificationPreference) -> NotificationPreference:
        self.db.add(preference)
        self.db.commit()
        self.db.refresh(preference)
        return preference
