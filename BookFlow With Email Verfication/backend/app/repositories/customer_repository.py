import uuid
from typing import List, Optional

from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.models.customer import Customer
from app.repositories.base import BaseRepository


class CustomerRepository(BaseRepository[Customer]):
    def __init__(self, db: Session):
        super().__init__(Customer, db)

    def list_by_business(self, business_id: uuid.UUID, search: Optional[str] = None) -> List[Customer]:
        query = self.db.query(Customer).filter(Customer.business_id == business_id)
        if search:
            like = f"%{search}%"
            query = query.filter(
                or_(
                    Customer.full_name.ilike(like),
                    Customer.email.ilike(like),
                    Customer.phone.ilike(like),
                )
            )
        return query.order_by(Customer.created_at.desc()).all()

    def recent_by_business(self, business_id: uuid.UUID, limit: int = 5) -> List[Customer]:
        return (
            self.db.query(Customer)
            .filter(Customer.business_id == business_id)
            .order_by(Customer.created_at.desc())
            .limit(limit)
            .all()
        )
