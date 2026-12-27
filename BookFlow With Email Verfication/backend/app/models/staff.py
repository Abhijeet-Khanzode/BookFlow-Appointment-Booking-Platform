import uuid
from datetime import datetime

from sqlalchemy import Column, String, Boolean, DateTime, ForeignKey, JSON, Table, Integer, Enum as SAEnum
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.core.database import Base
from app.models.business import DEFAULT_WORKING_HOURS
from app.utils.enums import StaffLiveStatus

staff_services = Table(
    "staff_services",
    Base.metadata,
    Column("staff_id", UUID(as_uuid=True), ForeignKey("staff.id", ondelete="CASCADE"), primary_key=True),
    Column("service_id", UUID(as_uuid=True), ForeignKey("services.id", ondelete="CASCADE"), primary_key=True),
)


class Staff(Base):
    __tablename__ = "staff"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    business_id = Column(UUID(as_uuid=True), ForeignKey("businesses.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)

    position = Column(String(150), nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)
    working_hours = Column(JSON, default=DEFAULT_WORKING_HOURS, nullable=False)

    # TokenTrack live status fields
    current_status = Column(SAEnum(StaffLiveStatus, name="staff_live_status", values_callable=lambda x: [e.value for e in x]), default=StaffLiveStatus.NOT_STARTED, nullable=False)
    delay_minutes = Column(Integer, default=0, nullable=False)
    status_updated_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    status_note = Column(String(255), nullable=True)

    business = relationship("Business", back_populates="staff")
    user = relationship("User", back_populates="staff_profile")
    assigned_services = relationship("Service", secondary=staff_services, back_populates="assigned_staff")
    appointments = relationship("Appointment", back_populates="staff")

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
