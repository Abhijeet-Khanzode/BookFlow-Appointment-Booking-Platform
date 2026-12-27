import uuid

from sqlalchemy.orm import Session

from app.models.business import Business
from app.models.user import User
from app.repositories.business_repository import BusinessRepository
from app.schemas.business import BusinessCreate, BusinessUpdate
from app.utils.enums import UserRole
from app.utils.exceptions import BadRequestException, NotFoundException, ForbiddenException


from app.models.staff import Staff
from app.utils.enums import StaffLiveStatus


class BusinessService:
    def __init__(self, db: Session):
        self.db = db
        self.repo = BusinessRepository(db)

    def create_business(self, owner: User, payload: BusinessCreate) -> Business:
        """Register a new business owned by the user and auto-provision owner's primary Staff profile."""
        if owner.role not in (UserRole.BUSINESS_OWNER, UserRole.SUPER_ADMIN):
            raise ForbiddenException("Only business owners can create a business")
        if self.repo.get_by_owner_id(owner.id):
            raise BadRequestException("You already have a registered business")

        business = Business(owner_id=owner.id, **payload.model_dump())
        business = self.repo.create(business)

        # Auto-create primary staff profile for business owner so they can manage live queue statuses immediately
        owner_staff = Staff(
            business_id=business.id,
            user_id=owner.id,
            position="Owner / Specialist",
            is_active=True,
            current_status=StaffLiveStatus.NOT_STARTED,
        )
        self.db.add(owner_staff)
        self.db.commit()

        return business

    def get_my_business(self, owner: User) -> Business:
        """Fetch the business profile registered to the current business owner."""
        business = self.repo.get_by_owner_id(owner.id)
        if not business:
            raise NotFoundException("No business found for this account")
        return business

    def get_business_or_404(self, business_id: uuid.UUID) -> Business:
        """Retrieve business record by ID or raise 404 NotFoundException."""
        business = self.repo.get(business_id)
        if not business:
            raise NotFoundException("Business not found")
        return business

    def update_business(self, owner: User, payload: BusinessUpdate) -> Business:
        """Update business profile settings (name, address, phone, working hours, default duration)."""
        business = self.get_my_business(owner)
        data = payload.model_dump(exclude_unset=True)
        return self.repo.update(business, data)
