import uuid

from fastapi import Depends
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import decode_token
from app.models.business import Business
from app.models.user import User
from app.repositories.business_repository import BusinessRepository
from app.repositories.staff_repository import StaffRepository
from app.repositories.user_repository import UserRepository
from app.utils.enums import UserRole
from app.utils.exceptions import UnauthorizedException, ForbiddenException, NotFoundException

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login", auto_error=False)

# Get current user
def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)) -> User:
    """Extract Authorization Bearer JWT token, decode claims, and return active User instance."""
    if not token:
        raise UnauthorizedException("Not authenticated")
    payload = decode_token(token)
    if not payload or payload.get("type") != "access":
        raise UnauthorizedException("Invalid or expired token")
    try:
        user_id = uuid.UUID(payload.get("sub"))
    except (ValueError, TypeError, AttributeError):
        raise UnauthorizedException("Invalid or expired token")
    user = UserRepository(db).get(user_id)
    if not user:
        raise UnauthorizedException("User not found")
    if not user.is_active:
        raise UnauthorizedException("This account has been deactivated")
    return user


def require_roles(*roles: UserRole):
    """Role-based access control (RBAC) dependency factory enforcing allowed user roles."""
    def dependency(current_user: User = Depends(get_current_user)) -> User:
        if current_user.role not in roles:
            raise ForbiddenException("You do not have permission to perform this action")
        return current_user

    return dependency


def get_current_business(
    current_user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> Business:
    """
    Resolves the business context for the current user.
    - Business owners: their own business.
    - Staff: the business they are assigned to.
    - Super admins: not applicable here (they operate across businesses via explicit IDs).
    """
    if current_user.role == UserRole.BUSINESS_OWNER:
        business = BusinessRepository(db).get_by_owner_id(current_user.id)
        if not business:
            raise NotFoundException("No business found for this account. Please create one first.")
        return business

    if current_user.role == UserRole.STAFF:
        staff = StaffRepository(db).get_by_user_id(current_user.id)
        if not staff:
            raise NotFoundException("No staff profile found for this account")
        business = BusinessRepository(db).get(staff.business_id)
        if not business:
            raise NotFoundException("Business not found")
        return business

    raise ForbiddenException("This account type does not have an associated business")
