from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import require_roles, get_current_business
from app.models.business import Business
from app.schemas.dashboard import DashboardOut
from app.services.dashboard_service import DashboardService
from app.utils.enums import UserRole

router = APIRouter(prefix="/api/v1/dashboard", tags=["Dashboard"])

owner_or_staff = require_roles(UserRole.BUSINESS_OWNER, UserRole.STAFF)


@router.get("", response_model=DashboardOut, dependencies=[Depends(owner_or_staff)])
def get_dashboard(business: Business = Depends(get_current_business), db: Session = Depends(get_db)):
    return DashboardService(db).get_dashboard(business)
