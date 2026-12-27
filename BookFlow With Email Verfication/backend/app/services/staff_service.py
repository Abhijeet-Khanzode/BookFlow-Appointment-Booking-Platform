import uuid
from typing import List

from sqlalchemy.orm import Session

from app.models.business import Business
from app.models.staff import Staff
from app.models.user import User
from app.repositories.staff_repository import StaffRepository
from app.repositories.user_repository import UserRepository
from app.repositories.service_repository import ServiceRepository
from app.core.security import hash_password
from app.schemas.staff import StaffCreate, StaffUpdate
from app.utils.enums import UserRole
from app.utils.exceptions import BadRequestException, NotFoundException


class StaffService:
    def __init__(self, db: Session):
        self.db = db
        self.repo = StaffRepository(db)
        self.user_repo = UserRepository(db)
        self.service_repo = ServiceRepository(db)

    def create_staff(self, business: Business, payload: StaffCreate) -> Staff:
        """Create a new staff User account and link it to the Business as a Staff profile."""
        if self.user_repo.get_by_email(payload.email):
            raise BadRequestException("An account with this email already exists")

        user = User(
            full_name=payload.full_name,
            email=payload.email,
            hashed_password=hash_password(payload.password),
            phone=payload.phone,
            role=UserRole.STAFF,
        )
        self.user_repo.create(user)

        staff = Staff(business_id=business.id, user_id=user.id, position=payload.position)
        if payload.assigned_service_ids:
            staff.assigned_services = self._resolve_services(business.id, payload.assigned_service_ids)
        return self.repo.create(staff)

    def list_staff(self, business: Business) -> List[Staff]:
        """Fetch all staff profiles registered under a specific business."""
        return self.repo.list_by_business(business.id)

    def get_staff_or_404(self, business: Business, staff_id: uuid.UUID) -> Staff:
        """Retrieve staff member by ID or raise 404 NotFoundException."""
        staff = self.repo.get(staff_id)
        if not staff or staff.business_id != business.id:
            raise NotFoundException("Staff member not found")
        return staff

    def update_staff(self, business: Business, staff_id: uuid.UUID, payload: StaffUpdate) -> Staff:
        """Update staff member details (position, active status, assigned services, working hours)."""
        staff = self.get_staff_or_404(business, staff_id)
        data = payload.model_dump(exclude_unset=True, exclude={"assigned_service_ids"})
        if payload.assigned_service_ids is not None:
            staff.assigned_services = self._resolve_services(business.id, payload.assigned_service_ids)
        return self.repo.update(staff, data)

    def delete_staff(self, business: Business, staff_id: uuid.UUID) -> None:
        """Delete staff profile from business."""
        staff = self.get_staff_or_404(business, staff_id)
        self.repo.delete(staff)

    def _resolve_services(self, business_id: uuid.UUID, service_ids: List[uuid.UUID]):
        """Helper method to validate and resolve Service model instances from service UUIDs."""
        services = []
        for sid in service_ids:
            service = self.service_repo.get(sid)
            if not service or service.business_id != business_id:
                raise BadRequestException(f"Service {sid} does not belong to this business")
            services.append(service)
        return services
