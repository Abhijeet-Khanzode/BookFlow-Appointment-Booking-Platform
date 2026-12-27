from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user, get_current_business
from app.models.business import Business
from app.models.user import User
from app.schemas.business import BusinessCreate, BusinessUpdate, BusinessOut
from app.services.business_service import BusinessService

router = APIRouter(prefix="/api/v1/business", tags=["Business"])


@router.post("", response_model=BusinessOut, status_code=201)
def create_business(
    payload: BusinessCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    return BusinessService(db).create_business(current_user, payload)


@router.get("/me", response_model=BusinessOut)
def get_my_business(business: Business = Depends(get_current_business)):
    return business


@router.patch("/me", response_model=BusinessOut)
def update_my_business(
    payload: BusinessUpdate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    return BusinessService(db).update_business(current_user, payload)
