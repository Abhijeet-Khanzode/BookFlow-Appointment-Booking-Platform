from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.core.security import verify_password, hash_password
from app.models.user import User
from app.repositories.user_repository import UserRepository
from app.schemas.user import UserOut, UserUpdate, PasswordChange
from app.utils.exceptions import BadRequestException

router = APIRouter(prefix="/api/v1/users", tags=["Users"])


@router.patch("/me", response_model=UserOut)
def update_profile(payload: UserUpdate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    repo = UserRepository(db)
    data = payload.model_dump(exclude_unset=True, exclude={"is_active"})
    return repo.update(current_user, data)


@router.post("/me/change-password", response_model=UserOut)
def change_password(
    payload: PasswordChange, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    if not verify_password(payload.current_password, current_user.hashed_password):
        raise BadRequestException("Current password is incorrect")
    repo = UserRepository(db)
    return repo.update(current_user, {"hashed_password": hash_password(payload.new_password), "must_change_password": False})
