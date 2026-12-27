import uuid
from typing import List

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import require_roles, get_current_business
from app.models.business import Business
from app.schemas.staff import StaffCreate, StaffUpdate, StaffOut
from app.services.staff_service import StaffService
from app.utils.enums import UserRole

router = APIRouter(prefix="/api/v1/staff", tags=["Staff"])

owner_only = require_roles(UserRole.BUSINESS_OWNER)
owner_or_staff = require_roles(UserRole.BUSINESS_OWNER, UserRole.STAFF)


@router.post("", response_model=StaffOut, status_code=201, dependencies=[Depends(owner_only)])
def create_staff(payload: StaffCreate, business: Business = Depends(get_current_business), db: Session = Depends(get_db)):
    return StaffService(db).create_staff(business, payload)


@router.get("", response_model=List[StaffOut], dependencies=[Depends(owner_or_staff)])
def list_staff(business: Business = Depends(get_current_business), db: Session = Depends(get_db)):
    return StaffService(db).list_staff(business)


@router.get("/{staff_id}", response_model=StaffOut, dependencies=[Depends(owner_or_staff)])
def get_staff(staff_id: uuid.UUID, business: Business = Depends(get_current_business), db: Session = Depends(get_db)):
    return StaffService(db).get_staff_or_404(business, staff_id)


@router.patch("/{staff_id}", response_model=StaffOut, dependencies=[Depends(owner_only)])
def update_staff(
    staff_id: uuid.UUID,
    payload: StaffUpdate,
    business: Business = Depends(get_current_business),
    db: Session = Depends(get_db),
):
    return StaffService(db).update_staff(business, staff_id, payload)


@router.delete("/{staff_id}", status_code=204, dependencies=[Depends(owner_only)])
def delete_staff(staff_id: uuid.UUID, business: Business = Depends(get_current_business), db: Session = Depends(get_db)):
    StaffService(db).delete_staff(business, staff_id)
