import uuid
from datetime import datetime, timedelta, timezone
from typing import List, Optional

from sqlalchemy.orm import Session

from app.models.appointment import Appointment
from app.models.business import Business
from app.models.staff import Staff
from app.repositories.appointment_repository import AppointmentRepository
from app.repositories.customer_repository import CustomerRepository
from app.repositories.service_repository import ServiceRepository
from app.repositories.staff_repository import StaffRepository
from app.schemas.appointment import (
    AppointmentCreate,
    AppointmentReschedule,
    AppointmentCancel,
    AppointmentStatusUpdate,
    AppointmentUpdateNotes,
)
from app.utils.enums import AppointmentStatus
from app.utils.exceptions import BadRequestException, NotFoundException, ConflictException


class AppointmentService:
    def __init__(self, db: Session):
        self.db = db
        self.repo = AppointmentRepository(db)
        self.customer_repo = CustomerRepository(db)
        self.service_repo = ServiceRepository(db)
        self.staff_repo = StaffRepository(db)

    def create_appointment(self, business: Business, payload: AppointmentCreate) -> Appointment:
        """Validate time slot overlap, lock DB row, and create an Appointment record for a business."""
        staff_id = payload.staff_id
        if staff_id:
            self.db.query(Staff).filter(Staff.id == staff_id).with_for_update().first()
        else:
            self.db.query(Business).filter(Business.id == business.id).with_for_update().first()

        customer = self.customer_repo.get(payload.customer_id)
        if not customer or customer.business_id != business.id:
            raise BadRequestException("Customer does not belong to this business")

        service = self.service_repo.get(payload.service_id)
        if not service or service.business_id != business.id:
            raise BadRequestException("Service does not belong to this business")
        if not service.is_active:
            raise BadRequestException("This service is not currently active")

        if staff_id:
            staff = self.staff_repo.get(staff_id)
            if not staff or staff.business_id != business.id:
                raise BadRequestException("Staff member does not belong to this business")
            if not staff.is_active:
                raise BadRequestException("This staff member is not currently active")

        start_time = payload.start_time
        if start_time.tzinfo is not None:
            start_time = start_time.astimezone(timezone.utc).replace(tzinfo=None)

        end_time = start_time + timedelta(minutes=service.duration_minutes)

        if start_time < datetime.now() - timedelta(minutes=1):
            raise BadRequestException("Cannot book an appointment in the past")

        if staff_id:
            self._assert_no_overlap(staff_id, start_time, end_time)

        appointment = Appointment(
            business_id=business.id,
            customer_id=customer.id,
            staff_id=staff_id,
            service_id=service.id,
            start_time=start_time,
            end_time=end_time,
            notes=payload.notes,
            status=AppointmentStatus.PENDING,
        )
        return self.repo.create(appointment)

    def list_appointments(
        self,
        business: Business,
        status: Optional[AppointmentStatus] = None,
        start: Optional[datetime] = None,
        end: Optional[datetime] = None,
    ) -> List[Appointment]:
        """Fetch all appointments for a business filtered by optional status or date range."""
        return self.repo.list_by_business(business.id, status=status, start=start, end=end)

    def get_appointment_or_404(self, business: Business, appointment_id: uuid.UUID) -> Appointment:
        """Retrieve appointment by ID or raise 404 NotFoundException."""
        appointment = self.repo.get(appointment_id)
        if not appointment or appointment.business_id != business.id:
            raise NotFoundException("Appointment not found")
        return appointment

    def reschedule_appointment(
        self, business: Business, appointment_id: uuid.UUID, payload: AppointmentReschedule
    ) -> Appointment:
        """Reschedule an existing appointment to a new non-overlapping time slot or staff member."""
        appointment = self.get_appointment_or_404(business, appointment_id)
        if appointment.status in (AppointmentStatus.CANCELLED, AppointmentStatus.COMPLETED):
            raise BadRequestException(f"Cannot reschedule a {appointment.status.value} appointment")

        duration = appointment.end_time - appointment.start_time
        new_start = payload.start_time
        if new_start.tzinfo is not None:
            new_start = new_start.astimezone(timezone.utc).replace(tzinfo=None)

        new_end = new_start + duration
        new_staff_id = payload.staff_id if payload.staff_id is not None else appointment.staff_id

        if new_start < datetime.now() - timedelta(minutes=1):
            raise BadRequestException("Cannot reschedule to a time in the past")

        if new_staff_id:
            self._assert_no_overlap(new_staff_id, new_start, new_end, exclude_appointment_id=appointment.id)

        return self.repo.update(
            appointment,
            {
                "start_time": new_start,
                "end_time": new_end,
                "staff_id": new_staff_id,
                "status": AppointmentStatus.PENDING,
            },
        )

    def cancel_appointment(
        self, business: Business, appointment_id: uuid.UUID, payload: AppointmentCancel
    ) -> Appointment:
        """Cancel an appointment and record cancellation reason."""
        appointment = self.get_appointment_or_404(business, appointment_id)
        if appointment.status == AppointmentStatus.CANCELLED:
            raise BadRequestException("Appointment is already cancelled")
        if appointment.status == AppointmentStatus.COMPLETED:
            raise BadRequestException("Cannot cancel a completed appointment")
        return self.repo.update(
            appointment,
            {
                "status": AppointmentStatus.CANCELLED,
                "cancellation_reason": payload.cancellation_reason,
            },
        )

    def update_status(
        self, business: Business, appointment_id: uuid.UUID, payload: AppointmentStatusUpdate
    ) -> Appointment:
        """Update appointment status (CONFIRMED/COMPLETED/CANCELLED)."""
        appointment = self.get_appointment_or_404(business, appointment_id)
        if appointment.status == AppointmentStatus.CANCELLED:
            raise BadRequestException("Cannot change status of a cancelled appointment")
        return self.repo.update(appointment, {"status": payload.status})

    def update_notes(
        self, business: Business, appointment_id: uuid.UUID, payload: AppointmentUpdateNotes
    ) -> Appointment:
        """Update notes/instructions attached to an appointment."""
        appointment = self.get_appointment_or_404(business, appointment_id)
        return self.repo.update(appointment, {"notes": payload.notes})

    def _assert_no_overlap(
        self,
        staff_id: uuid.UUID,
        start_time: datetime,
        end_time: datetime,
        exclude_appointment_id: Optional[uuid.UUID] = None,
    ) -> None:
        """Helper method to check for overlapping appointments for a staff member."""
        conflicts = self.repo.find_overlapping(staff_id, start_time, end_time, exclude_appointment_id)
        if conflicts:
            raise ConflictException(
                "This staff member already has an appointment that overlaps this time slot"
            )
