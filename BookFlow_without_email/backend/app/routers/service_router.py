import uuid
from typing import List

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import require_roles, get_current_business
from app.models.business import Business
from app.schemas.service import ServiceCreate, ServiceUpdate, ServiceOut
from app.services.service_service import ServiceService
from app.utils.enums import UserRole

router = APIRouter(prefix="/api/v1/services", tags=["Services"])

owner_only = require_roles(UserRole.BUSINESS_OWNER)
owner_or_staff = require_roles(UserRole.BUSINESS_OWNER, UserRole.STAFF)


@router.post("", response_model=ServiceOut, status_code=201, dependencies=[Depends(owner_only)])
def create_service(payload: ServiceCreate, business: Business = Depends(get_current_business), db: Session = Depends(get_db)):
    return ServiceService(db).create_service(business, payload)


@router.get("", response_model=List[ServiceOut], dependencies=[Depends(owner_or_staff)])
def list_services(business: Business = Depends(get_current_business), db: Session = Depends(get_db)):
    return ServiceService(db).list_services(business)


@router.get("/{service_id}", response_model=ServiceOut, dependencies=[Depends(owner_or_staff)])
def get_service(service_id: uuid.UUID, business: Business = Depends(get_current_business), db: Session = Depends(get_db)):
    return ServiceService(db).get_service_or_404(business, service_id)


@router.patch("/{service_id}", response_model=ServiceOut, dependencies=[Depends(owner_only)])
def update_service(
    service_id: uuid.UUID,
    payload: ServiceUpdate,
    business: Business = Depends(get_current_business),
    db: Session = Depends(get_db),
):
    return ServiceService(db).update_service(business, service_id, payload)


@router.delete("/{service_id}", status_code=204, dependencies=[Depends(owner_only)])
def delete_service(service_id: uuid.UUID, business: Business = Depends(get_current_business), db: Session = Depends(get_db)):
    ServiceService(db).delete_service(business, service_id)
