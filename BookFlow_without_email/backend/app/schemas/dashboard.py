from typing import List

from pydantic import BaseModel

from app.schemas.appointment import AppointmentDetailOut
from app.schemas.customer import CustomerOut


class DashboardStats(BaseModel):
    today_count: int
    upcoming_count: int
    completed_count: int
    cancelled_count: int
    total_customers: int
    total_revenue_completed: float


class DashboardOut(BaseModel):
    stats: DashboardStats
    today_appointments: List[AppointmentDetailOut]
    upcoming_appointments: List[AppointmentDetailOut]
    recent_customers: List[CustomerOut]
