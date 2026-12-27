import uuid
from typing import List, Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import require_roles, get_current_business
from app.models.business import Business
from app.schemas.customer import CustomerCreate, CustomerUpdate, CustomerOut, CustomerHistoryItem
from app.services.customer_service import CustomerService
from app.utils.enums import UserRole

router = APIRouter(prefix="/api/v1/customers", tags=["Customers"])

owner_or_staff = require_roles(UserRole.BUSINESS_OWNER, UserRole.STAFF)


@router.post("", response_model=CustomerOut, status_code=201, dependencies=[Depends(owner_or_staff)])
def create_customer(payload: CustomerCreate, business: Business = Depends(get_current_business), db: Session = Depends(get_db)):
    return CustomerService(db).create_customer(business, payload)


@router.get("", response_model=List[CustomerOut], dependencies=[Depends(owner_or_staff)])
def list_customers(
    search: Optional[str] = Query(None),
    business: Business = Depends(get_current_business),
    db: Session = Depends(get_db),
):
    return CustomerService(db).list_customers(business, search=search)


@router.get("/{customer_id}", response_model=CustomerOut, dependencies=[Depends(owner_or_staff)])
def get_customer(customer_id: uuid.UUID, business: Business = Depends(get_current_business), db: Session = Depends(get_db)):
    return CustomerService(db).get_customer_or_404(business, customer_id)


@router.get("/{customer_id}/history", response_model=List[CustomerHistoryItem], dependencies=[Depends(owner_or_staff)])
def get_customer_history(customer_id: uuid.UUID, business: Business = Depends(get_current_business), db: Session = Depends(get_db)):
    appointments = CustomerService(db).get_history(business, customer_id)
    return [
        CustomerHistoryItem(
            id=a.id,
            service_name=a.service.name if a.service else None,
            staff_name=a.staff.user.full_name if a.staff and a.staff.user else None,
            start_time=a.start_time,
            end_time=a.end_time,
            status=a.status.value,
        )
        for a in appointments
    ]


@router.patch("/{customer_id}", response_model=CustomerOut, dependencies=[Depends(owner_or_staff)])
def update_customer(
    customer_id: uuid.UUID,
    payload: CustomerUpdate,
    business: Business = Depends(get_current_business),
    db: Session = Depends(get_db),
):
    return CustomerService(db).update_customer(business, customer_id, payload)


@router.delete("/{customer_id}", status_code=204, dependencies=[Depends(owner_or_staff)])
def delete_customer(customer_id: uuid.UUID, business: Business = Depends(get_current_business), db: Session = Depends(get_db)):
    CustomerService(db).delete_customer(business, customer_id)
