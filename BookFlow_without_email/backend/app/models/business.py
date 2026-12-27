import uuid
from datetime import datetime

from sqlalchemy import Column, String, DateTime, ForeignKey, Enum as SAEnum, JSON, Integer
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.core.database import Base
from app.utils.enums import BusinessType

DEFAULT_WORKING_HOURS = {
    "monday": {"open": "09:00", "close": "18:00", "closed": False},
    "tuesday": {"open": "09:00", "close": "18:00", "closed": False},
    "wednesday": {"open": "09:00", "close": "18:00", "closed": False},
    "thursday": {"open": "09:00", "close": "18:00", "closed": False},
    "friday": {"open": "09:00", "close": "18:00", "closed": False},
    "saturday": {"open": "10:00", "close": "14:00", "closed": False},
    "sunday": {"open": "00:00", "close": "00:00", "closed": True},
}


class Business(Base):
    __tablename__ = "businesses"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    owner_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)

    name = Column(String(200), nullable=False)
    tagline = Column(String(255), nullable=True)
    business_type = Column(SAEnum(BusinessType, name="business_type"), default=BusinessType.OTHER, nullable=False)
    logo_url = Column(String(500), nullable=True)

    address = Column(String(500), nullable=True)
    phone = Column(String(30), nullable=True)
    email = Column(String(255), nullable=True)
    timezone = Column(String(100), default="UTC", nullable=False)

    working_hours = Column(JSON, default=DEFAULT_WORKING_HOURS, nullable=False)
    default_appointment_duration = Column(Integer, default=30, nullable=False)  # minutes
    booking_buffer_minutes = Column(Integer, default=0, nullable=False)

    owner = relationship("User", back_populates="owned_business", foreign_keys=[owner_id])
    staff = relationship("Staff", back_populates="business", cascade="all, delete-orphan")
    services = relationship("Service", back_populates="business", cascade="all, delete-orphan")
    customers = relationship("Customer", back_populates="business", cascade="all, delete-orphan")
    appointments = relationship("Appointment", back_populates="business", cascade="all, delete-orphan")

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
