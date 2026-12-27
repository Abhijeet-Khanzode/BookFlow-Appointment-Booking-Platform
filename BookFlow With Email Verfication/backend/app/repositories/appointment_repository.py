import uuid
from datetime import datetime, date, timedelta
from typing import List, Optional

from sqlalchemy import and_
from sqlalchemy.orm import Session, joinedload

from app.models.appointment import Appointment
from app.repositories.base import BaseRepository
from app.utils.enums import AppointmentStatus

ACTIVE_STATUSES = (AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED)


class AppointmentRepository(BaseRepository[Appointment]):
    def __init__(self, db: Session):
        super().__init__(Appointment, db)

    def list_by_business(
        self,
        business_id: uuid.UUID,
        status: Optional[AppointmentStatus] = None,
        start: Optional[datetime] = None,
        end: Optional[datetime] = None,
    ) -> List[Appointment]:
        query = (
            self.db.query(Appointment)
            .options(
                joinedload(Appointment.customer),
                joinedload(Appointment.service),
                joinedload(Appointment.staff),
            )
            .filter(Appointment.business_id == business_id)
        )
        if status:
            query = query.filter(Appointment.status == status)
        if start:
            query = query.filter(Appointment.start_time >= start)
        if end:
            query = query.filter(Appointment.start_time < end)
        return query.order_by(Appointment.start_time.asc()).all()

    def list_by_customer(self, customer_id: uuid.UUID) -> List[Appointment]:
        return (
            self.db.query(Appointment)
            .filter(Appointment.customer_id == customer_id)
            .order_by(Appointment.start_time.desc())
            .all()
        )

    def find_overlapping(
        self,
        staff_id: uuid.UUID,
        start_time: datetime,
        end_time: datetime,
        exclude_appointment_id: Optional[uuid.UUID] = None,
    ) -> List[Appointment]:
        """Return active appointments for this staff member that overlap the given window."""
        query = self.db.query(Appointment).filter(
            Appointment.staff_id == staff_id,
            Appointment.status.in_(ACTIVE_STATUSES),
            Appointment.start_time < end_time,
            Appointment.end_time > start_time,
        )
        if exclude_appointment_id:
            query = query.filter(Appointment.id != exclude_appointment_id)
        return query.all()

    def find_business_overlapping(
        self,
        business_id: uuid.UUID,
        start_time: datetime,
        end_time: datetime,
        exclude_appointment_id: Optional[uuid.UUID] = None,
    ) -> List[Appointment]:
        """Return active appointments for this business that overlap the given window."""
        query = self.db.query(Appointment).filter(
            Appointment.business_id == business_id,
            Appointment.status.in_(ACTIVE_STATUSES),
            Appointment.start_time < end_time,
            Appointment.end_time > start_time,
        )
        if exclude_appointment_id:
            query = query.filter(Appointment.id != exclude_appointment_id)
        return query.all()

    def today_for_business(self, business_id: uuid.UUID) -> List[Appointment]:
        today_start = datetime.combine(date.today(), datetime.min.time())
        today_end = today_start + timedelta(days=1)
        return self.list_by_business(business_id, start=today_start, end=today_end)

    def upcoming_for_business(self, business_id: uuid.UUID, limit: int = 10) -> List[Appointment]:
        now = datetime.utcnow()
        return (
            self.db.query(Appointment)
            .filter(
                Appointment.business_id == business_id,
                Appointment.start_time >= now,
                Appointment.status.in_(ACTIVE_STATUSES),
            )
            .order_by(Appointment.start_time.asc())
            .limit(limit)
            .all()
        )

    def count_by_status(self, business_id: uuid.UUID, status: AppointmentStatus) -> int:
        return (
            self.db.query(Appointment)
            .filter(Appointment.business_id == business_id, Appointment.status == status)
            .count()
        )
