import uuid
from datetime import datetime, timedelta, timezone
from typing import List, Optional

from sqlalchemy.orm import Session, joinedload

from app.models.appointment import Appointment
from app.models.business import Business
from app.models.customer import Customer
from app.models.service import Service
from app.models.staff import Staff
from app.models.user import User
from app.repositories.appointment_repository import AppointmentRepository
from app.repositories.business_repository import BusinessRepository
from app.repositories.customer_repository import CustomerRepository
from app.repositories.service_repository import ServiceRepository
from app.repositories.staff_repository import StaffRepository
from app.schemas.customer_portal import (
    BusinessSummaryOut,
    BusinessDetailsOut,
    CustomerAppointmentCreate,
    CustomerAppointmentOut,
    TimeSlotOut,
)
from app.schemas.service import ServiceOut
from app.schemas.staff import StaffOut
from app.utils.enums import AppointmentStatus
from app.utils.exceptions import BadRequestException, NotFoundException, ConflictException


class CustomerPortalService:
    def __init__(self, db: Session):
        self.db = db
        self.business_repo = BusinessRepository(db)
        self.service_repo = ServiceRepository(db)
        self.staff_repo = StaffRepository(db)
        self.customer_repo = CustomerRepository(db)
        self.appointment_repo = AppointmentRepository(db)

    def list_active_businesses(self, current_user: User) -> List[BusinessSummaryOut]:
        """Fetch all active registered businesses with their active services for customer browsing."""
        businesses = (
            self.db.query(Business)
            .options(joinedload(Business.services))
            .order_by(Business.name)
            .all()
        )
        return [
            BusinessSummaryOut(
                id=b.id,
                name=b.name,
                tagline=b.tagline,
                business_type=b.business_type.value if hasattr(b.business_type, "value") else str(b.business_type),
                address=b.address,
                phone=b.phone,
                email=b.email,
                working_hours=b.working_hours,
                services=[ServiceOut.model_validate(s) for s in (b.services or []) if s.is_active],
            )
            for b in businesses
        ]

    def get_business_details(self, business_id: uuid.UUID) -> BusinessDetailsOut:
        """Fetch complete business profile details along with active services and staff members."""
        business = self.business_repo.get(business_id)
        if not business:
            raise NotFoundException("Business not found")

        services = self.service_repo.list_by_business(business_id)
        active_services = [s for s in services if s.is_active]

        staff_members = self.staff_repo.list_by_business(business_id)
        active_staff = [s for s in staff_members if s.is_active]

        return BusinessDetailsOut(
            id=business.id,
            name=business.name,
            tagline=business.tagline,
            business_type=business.business_type.value if hasattr(business.business_type, "value") else str(business.business_type),
            address=business.address,
            phone=business.phone,
            email=business.email,
            services=[ServiceOut.model_validate(s) for s in active_services],
            staff=[StaffOut.model_validate(st) for st in active_staff],
        )

    def get_available_time_slots(
        self,
        business_id: uuid.UUID,
        service_id: uuid.UUID,
        date_str: str,
        staff_id: Optional[uuid.UUID] = None,
        buffer_minutes: int = 0,
        current_user: Optional[User] = None,
    ) -> List[TimeSlotOut]:
        """Compute available booking time slots for a business, service, and date based on working hours and existing appointments."""
        business = self.business_repo.get(business_id)
        if not business:
            raise NotFoundException("Business not found")

        service = self.service_repo.get(service_id)
        if not service or service.business_id != business.id:
            raise BadRequestException("Service not found")

        try:
            target_date = datetime.strptime(date_str, "%Y-%m-%d").date()
        except ValueError:
            raise BadRequestException("Invalid date format. Use YYYY-MM-DD")

        day_name = target_date.strftime("%A").lower()
        wh = (business.working_hours or {}).get(day_name)
        if not wh or wh.get("closed", False):
            return []

        open_str = wh.get("open", "09:00")
        close_str = wh.get("close", "18:00")

        try:
            open_time = datetime.strptime(open_str, "%H:%M").time()
            close_time = datetime.strptime(close_str, "%H:%M").time()
        except ValueError:
            open_time = datetime.strptime("09:00", "%H:%M").time()
            close_time = datetime.strptime("18:00", "%H:%M").time()

        day_start = datetime.combine(target_date, open_time)
        day_end = datetime.combine(target_date, close_time)

        effective_duration = service.duration_minutes if (service and service.duration_minutes > 0) else (business.default_appointment_duration or 30)
        duration = timedelta(minutes=effective_duration)
        buffer_delta = timedelta(minutes=buffer_minutes)
        slot_step = timedelta(minutes=effective_duration)

        now_local = datetime.now()
        active_staff = [st for st in self.staff_repo.list_by_business(business.id) if st.is_active]

        day_appts = self.appointment_repo.list_by_business(business.id, start=day_start - timedelta(days=1), end=day_end + timedelta(days=1))
        active_appts = [a for a in day_appts if a.status in (AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED)]

        user_active_appts = []
        if current_user:
            u_cust_ids = [
                c.id for c in self.db.query(Customer)
                .filter((Customer.user_id == current_user.id) | (Customer.email == current_user.email))
                .all()
            ]
            if u_cust_ids:
                user_active_appts = (
                    self.db.query(Appointment)
                    .filter(
                        Appointment.customer_id.in_(u_cust_ids),
                        Appointment.status.in_([AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED]),
                        Appointment.start_time >= day_start - timedelta(days=1),
                        Appointment.end_time <= day_end + timedelta(days=1),
                    )
                    .all()
                )

        slots = []
        curr = day_start

        def is_staff_free(st_id: uuid.UUID, s_start: datetime, s_end: datetime) -> bool:
            for a in active_appts:
                if a.staff_id is None or a.staff_id == st_id:
                    buffered_end = a.end_time + buffer_delta
                    if s_start < buffered_end and s_end > a.start_time:
                        return False
            return True

        def is_business_free(s_start: datetime, s_end: datetime) -> bool:
            for a in active_appts:
                buffered_end = a.end_time + buffer_delta
                if s_start < buffered_end and s_end > a.start_time:
                    return False
            return True

        while curr + duration <= day_end:
            slot_start = curr
            slot_end = curr + duration

            available = True
            if slot_start < now_local + timedelta(minutes=5):
                available = False
            else:
                if staff_id:
                    available = is_staff_free(staff_id, slot_start, slot_end)
                else:
                    if active_staff:
                        available = any(is_staff_free(st.id, slot_start, slot_end) for st in active_staff)
                    else:
                        available = is_business_free(slot_start, slot_end)

            if available and user_active_appts:
                for ua in user_active_appts:
                    if slot_start < ua.end_time and slot_end > ua.start_time:
                        available = False
                        break

            disp_start = slot_start.strftime("%I:%M %p").lstrip("0")
            disp_end = slot_end.strftime("%I:%M %p").lstrip("0")

            slots.append(
                TimeSlotOut(
                    start_time=slot_start,
                    end_time=slot_end,
                    display_time=disp_start,
                    display_end_time=disp_end,
                    available=available,
                )
            )

            curr += slot_step

        return slots

    def get_customer_appointments(self, current_user: User) -> List[CustomerAppointmentOut]:
        """Fetch all appointments booked by the current customer across all businesses."""
        # Find all Customer profile IDs linked to this user's ID or email
        customers = (
            self.db.query(Customer)
            .filter((Customer.user_id == current_user.id) | (Customer.email == current_user.email))
            .all()
        )
        if not customers:
            return []

        customer_ids = [c.id for c in customers]

        appointments = (
            self.db.query(Appointment)
            .options(
                joinedload(Appointment.business),
                joinedload(Appointment.service),
                joinedload(Appointment.staff).joinedload(Staff.user),
            )
            .filter(Appointment.customer_id.in_(customer_ids))
            .order_by(Appointment.start_time.desc())
            .all()
        )

        return [
            CustomerAppointmentOut(
                id=a.id,
                business_id=a.business_id,
                business_name=a.business.name if a.business else "Business",
                service_name=a.service.name if a.service else None,
                staff_name=a.staff.user.full_name if a.staff and a.staff.user else None,
                start_time=a.start_time,
                end_time=a.end_time,
                status=a.status,
                notes=a.notes,
                cancellation_reason=a.cancellation_reason,
                created_at=a.created_at,
            )
            for a in appointments
        ]

    def book_appointment(self, current_user: User, payload: CustomerAppointmentCreate) -> CustomerAppointmentOut:
        """Validate time slot availability, acquire transactional row lock, assign staff, and create Appointment record."""
        # Acquire transactional row lock to prevent race conditions during concurrent bookings
        if payload.staff_id:
            self.db.query(Staff).filter(Staff.id == payload.staff_id).with_for_update().first()
        else:
            self.db.query(Business).filter(Business.id == payload.business_id).with_for_update().first()

        business = self.business_repo.get(payload.business_id)
        if not business:
            raise NotFoundException("Business not found")

        service = self.service_repo.get(payload.service_id)
        if not service or service.business_id != business.id:
            raise BadRequestException("Service does not belong to this business")
        if not service.is_active:
            raise BadRequestException("This service is not currently active")

        if payload.staff_id:
            staff = self.staff_repo.get(payload.staff_id)
            if not staff or staff.business_id != business.id:
                raise BadRequestException("Staff member does not belong to this business")
            if not staff.is_active:
                raise BadRequestException("This staff member is not currently active")

        start_time = payload.start_time
        if start_time.tzinfo is not None:
            start_time = start_time.astimezone(timezone.utc).replace(tzinfo=None)

        end_time = start_time + timedelta(minutes=service.duration_minutes)

        if start_time < datetime.now() - timedelta(minutes=1):
            raise BadRequestException("Cannot book a time slot in the past")

        # Check if customer already has an active appointment overlapping this time slot across ANY business
        user_customer_ids = [
            c.id for c in self.db.query(Customer)
            .filter((Customer.user_id == current_user.id) | (Customer.email == current_user.email))
            .all()
        ]
        if user_customer_ids:
            customer_conflicts = (
                self.db.query(Appointment)
                .filter(
                    Appointment.customer_id.in_(user_customer_ids),
                    Appointment.status.in_([AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED]),
                    Appointment.start_time < end_time,
                    Appointment.end_time > start_time,
                )
                .first()
            )
            if customer_conflicts:
                raise ConflictException("You already have another active appointment booked at this time slot")

        selected_staff_id = payload.staff_id

        if selected_staff_id:
            conflicts = self.appointment_repo.find_overlapping(selected_staff_id, start_time, end_time)
            if conflicts:
                raise ConflictException("This time slot has already been booked by another user")
        else:
            # Auto-assign first available free staff member for this time window
            active_staff = [st for st in self.staff_repo.list_by_business(business.id) if st.is_active]
            assigned = False
            for st in active_staff:
                if not self.appointment_repo.find_overlapping(st.id, start_time, end_time):
                    selected_staff_id = st.id
                    assigned = True
                    break
            if not assigned:
                # If business has no staff or all staff are busy, check business-level overlap
                conflicts = self.appointment_repo.find_business_overlapping(business.id, start_time, end_time)
                if conflicts or active_staff:
                    raise ConflictException("This time slot has already been booked by another user")

        # Find existing Customer profile for this business or create one
        customer = (
            self.db.query(Customer)
            .filter(
                Customer.business_id == business.id,
                (Customer.user_id == current_user.id) | (Customer.email == current_user.email),
            )
            .first()
        )

        if not customer:
            customer = Customer(
                business_id=business.id,
                user_id=current_user.id,
                full_name=current_user.full_name,
                email=current_user.email,
                phone=current_user.phone,
            )
            self.db.add(customer)
            self.db.commit()
            self.db.refresh(customer)
        elif not customer.user_id:
            customer.user_id = current_user.id
            self.db.commit()

        appointment = Appointment(
            business_id=business.id,
            customer_id=customer.id,
            staff_id=selected_staff_id,
            service_id=service.id,
            start_time=start_time,
            end_time=end_time,
            notes=payload.notes,
            status=AppointmentStatus.PENDING,
        )

        self.db.add(appointment)
        self.db.commit()
        self.db.refresh(appointment)

        staff_name = None
        if appointment.staff_id:
            st = self.staff_repo.get(appointment.staff_id)
            if st and st.user:
                staff_name = st.user.full_name

        return CustomerAppointmentOut(
            id=appointment.id,
            business_id=business.id,
            business_name=business.name,
            service_name=service.name,
            staff_name=staff_name,
            start_time=appointment.start_time,
            end_time=appointment.end_time,
            status=appointment.status,
            notes=appointment.notes,
            cancellation_reason=appointment.cancellation_reason,
            created_at=appointment.created_at,
        )

    def cancel_appointment(self, current_user: User, appointment_id: uuid.UUID, reason: Optional[str] = None) -> CustomerAppointmentOut:
        """Cancel an appointment owned by the current customer and record cancellation reason."""
        appointment = self.db.query(Appointment).options(
            joinedload(Appointment.business),
            joinedload(Appointment.service),
            joinedload(Appointment.staff).joinedload(Staff.user),
            joinedload(Appointment.customer),
        ).filter(Appointment.id == appointment_id).first()

        if not appointment:
            raise NotFoundException("Appointment not found")

        if appointment.customer.user_id != current_user.id and appointment.customer.email != current_user.email:
            raise BadRequestException("You do not have permission to cancel this appointment")

        if appointment.status == AppointmentStatus.CANCELLED:
            raise BadRequestException("Appointment is already cancelled")
        if appointment.status == AppointmentStatus.COMPLETED:
            raise BadRequestException("Cannot cancel a completed appointment")

        appointment.status = AppointmentStatus.CANCELLED
        appointment.cancellation_reason = reason or "Cancelled by customer"
        self.db.commit()
        self.db.refresh(appointment)

        return CustomerAppointmentOut(
            id=appointment.id,
            business_id=appointment.business_id,
            business_name=appointment.business.name if appointment.business else "Business",
            service_name=appointment.service.name if appointment.service else None,
            staff_name=appointment.staff.user.full_name if appointment.staff and appointment.staff.user else None,
            start_time=appointment.start_time,
            end_time=appointment.end_time,
            status=appointment.status,
            notes=appointment.notes,
            cancellation_reason=appointment.cancellation_reason,
            created_at=appointment.created_at,
        )
