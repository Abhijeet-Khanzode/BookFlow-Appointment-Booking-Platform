import uuid
from datetime import datetime

from sqlalchemy import Column, String, DateTime, ForeignKey, Enum as SAEnum, Text, Integer
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.core.database import Base
from app.utils.enums import AppointmentStatus, QueueStatus

"""
Model represent  your Database table as a python class
we work with python objects 
we dont need to write a queries like "Select * from tables"
so database operation becomes very easy.
Sql Alchemy can perform database queries internally.

"""
class Appointment(Base):
    __tablename__ = "appointments"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    business_id = Column(UUID(as_uuid=True), ForeignKey("businesses.id", ondelete="CASCADE"), nullable=False)
    customer_id = Column(UUID(as_uuid=True), ForeignKey("customers.id", ondelete="CASCADE"), nullable=False)
    staff_id = Column(UUID(as_uuid=True), ForeignKey("staff.id", ondelete="SET NULL"), nullable=True)
    service_id = Column(UUID(as_uuid=True), ForeignKey("services.id", ondelete="SET NULL"), nullable=True)

    start_time = Column(DateTime, nullable=False, index=True)
    end_time = Column(DateTime, nullable=False, index=True)
    status = Column(SAEnum(AppointmentStatus, name="appointment_status"), default=AppointmentStatus.PENDING, nullable=False)
    notes = Column(Text, nullable=True)
    cancellation_reason = Column(Text, nullable=True)

    # TokenTrack live queue fields
    token_number = Column(Integer, nullable=True, index=True)
    checked_in_at = Column(DateTime, nullable=True)
    served_at = Column(DateTime, nullable=True)
    queue_status = Column(SAEnum(QueueStatus, name="queue_status", values_callable=lambda x: [e.value for e in x]), default=QueueStatus.WAITING, nullable=False, index=True)

    business = relationship("Business", back_populates="appointments")
    customer = relationship("Customer", back_populates="appointments")
    staff = relationship("Staff", back_populates="appointments")
    service = relationship("Service", back_populates="appointments")

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    # Property return customer full name if exists when it called else return """
    @property
    def customer_name(self) -> str:
        return self.customer.full_name if self.customer else ""

    @property
    def service_name(self) -> str:
        return self.service.name if self.service else ""

    @property
    def staff_name(self) -> str:
        return self.staff.full_name if self.staff else ""
