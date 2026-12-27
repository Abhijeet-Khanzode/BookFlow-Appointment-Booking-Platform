import uuid
from typing import Optional, List

from sqlalchemy.orm import Session, joinedload

from app.models.staff import Staff
from app.models.business import Business
from app.repositories.base import BaseRepository
from app.utils.enums import StaffLiveStatus


class StaffRepository(BaseRepository[Staff]):
    def __init__(self, db: Session):
        super().__init__(Staff, db)

    def get_by_user_id(self, user_id: uuid.UUID) -> Optional[Staff]:
        return self.db.query(Staff).options(joinedload(Staff.user)).filter(Staff.user_id == user_id).first()

    def list_by_business(self, business_id: uuid.UUID) -> List[Staff]:
        staff_list = self.db.query(Staff).options(joinedload(Staff.user)).filter(Staff.business_id == business_id).all()
        if not staff_list:
            business = self.db.query(Business).filter(Business.id == business_id).first()
            if business and business.owner_id:
                existing_owner_staff = self.db.query(Staff).filter(Staff.user_id == business.owner_id).first()
                if not existing_owner_staff:
                    new_staff = Staff(
                        business_id=business.id,
                        user_id=business.owner_id,
                        position="Owner / Specialist",
                        is_active=True,
                        current_status=StaffLiveStatus.NOT_STARTED,
                    )
                    self.db.add(new_staff)
                    self.db.commit()
                    staff_list = self.db.query(Staff).options(joinedload(Staff.user)).filter(Staff.business_id == business_id).all()
        return staff_list
