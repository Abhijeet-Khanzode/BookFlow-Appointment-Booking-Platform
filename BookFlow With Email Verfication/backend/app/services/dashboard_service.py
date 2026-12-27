from sqlalchemy.orm import Session

from app.models.business import Business
from app.repositories.appointment_repository import AppointmentRepository
from app.repositories.customer_repository import CustomerRepository
from app.schemas.appointment import AppointmentDetailOut
from app.schemas.customer import CustomerOut
from app.schemas.dashboard import DashboardOut, DashboardStats
from app.utils.enums import AppointmentStatus


def _to_detail(appointment) -> AppointmentDetailOut:
    return AppointmentDetailOut(
        id=appointment.id,
        business_id=appointment.business_id,
        customer_id=appointment.customer_id,
        staff_id=appointment.staff_id,
        service_id=appointment.service_id,
        start_time=appointment.start_time,
        end_time=appointment.end_time,
        status=appointment.status,
        notes=appointment.notes,
        cancellation_reason=appointment.cancellation_reason,
        created_at=appointment.created_at,
        customer_name=appointment.customer.full_name if appointment.customer else None,
        staff_name=appointment.staff.user.full_name if appointment.staff and appointment.staff.user else None,
        service_name=appointment.service.name if appointment.service else None,
    )


class DashboardService:
    def __init__(self, db: Session):
        self.db = db
        self.appointment_repo = AppointmentRepository(db)
        self.customer_repo = CustomerRepository(db)

    def get_dashboard(self, business: Business) -> DashboardOut:
        today_appts = self.appointment_repo.today_for_business(business.id)
        upcoming_appts = self.appointment_repo.upcoming_for_business(business.id, limit=10)
        completed = self.appointment_repo.list_by_business(business.id, status=AppointmentStatus.COMPLETED)
        cancelled_count = self.appointment_repo.count_by_status(business.id, AppointmentStatus.CANCELLED)
        recent_customers = self.customer_repo.recent_by_business(business.id, limit=5)
        all_customers = self.customer_repo.list_by_business(business.id)

        total_revenue = sum(
            float(a.service.price) for a in completed if a.service is not None
        )

        stats = DashboardStats(
            today_count=len(today_appts),
            upcoming_count=len(upcoming_appts),
            completed_count=len(completed),
            cancelled_count=cancelled_count,
            total_customers=len(all_customers),
            total_revenue_completed=round(total_revenue, 2),
        )

        return DashboardOut(
            stats=stats,
            today_appointments=[_to_detail(a) for a in today_appts],
            upcoming_appointments=[_to_detail(a) for a in upcoming_appts],
            recent_customers=[CustomerOut.model_validate(c) for c in recent_customers],
        )
