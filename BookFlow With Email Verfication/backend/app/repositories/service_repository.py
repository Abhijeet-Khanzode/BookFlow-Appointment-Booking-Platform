import uuid
from typing import List

from sqlalchemy.orm import Session

from app.models.service import Service
from app.repositories.base import BaseRepository


class ServiceRepository(BaseRepository[Service]):
    def __init__(self, db: Session):
        super().__init__(Service, db)

    def list_by_business(self, business_id: uuid.UUID) -> List[Service]:
        return self.db.query(Service).filter(Service.business_id == business_id).all()
