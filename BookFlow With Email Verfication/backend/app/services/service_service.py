import uuid
from typing import List

from sqlalchemy.orm import Session

from app.models.business import Business
from app.models.service import Service
from app.repositories.service_repository import ServiceRepository
from app.schemas.service import ServiceCreate, ServiceUpdate
from app.utils.exceptions import NotFoundException


class ServiceService:
    def __init__(self, db: Session):
        self.db = db
        self.repo = ServiceRepository(db)

    def create_service(self, business: Business, payload: ServiceCreate) -> Service:
        """Create a new offered service (name, price, duration) for a business."""
        service = Service(business_id=business.id, **payload.model_dump())
        return self.repo.create(service)

    def list_services(self, business: Business) -> List[Service]:
        """Fetch all offered services belonging to a business."""
        return self.repo.list_by_business(business.id)

    def get_service_or_404(self, business: Business, service_id: uuid.UUID) -> Service:
        """Retrieve service by ID or raise 404 NotFoundException."""
        service = self.repo.get(service_id)
        if not service or service.business_id != business.id:
            raise NotFoundException("Service not found")
        return service

    def update_service(self, business: Business, service_id: uuid.UUID, payload: ServiceUpdate) -> Service:
        """Update service details (name, duration, price, active status)."""
        service = self.get_service_or_404(business, service_id)
        data = payload.model_dump(exclude_unset=True)
        return self.repo.update(service, data)

    def delete_service(self, business: Business, service_id: uuid.UUID) -> None:
        """Delete a service from business offerings."""
        service = self.get_service_or_404(business, service_id)
        self.repo.delete(service)
