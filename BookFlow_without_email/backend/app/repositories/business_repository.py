import uuid
from typing import Optional

from sqlalchemy.orm import Session

from app.models.business import Business
from app.repositories.base import BaseRepository


class BusinessRepository(BaseRepository[Business]):
    def __init__(self, db: Session):
        super().__init__(Business, db)

    def get_by_owner_id(self, owner_id: uuid.UUID) -> Optional[Business]:
        return self.db.query(Business).filter(Business.owner_id == owner_id).first()
