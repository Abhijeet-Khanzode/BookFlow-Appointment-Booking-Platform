import uuid

from sqlalchemy.orm import Session

from app.core.security import hash_password, verify_password, create_access_token, create_refresh_token, decode_token
from app.models.user import User
from app.repositories.user_repository import UserRepository
from app.schemas.auth import TokenResponse, AccessTokenResponse
from app.schemas.user import UserCreate
from app.utils.enums import UserRole
from app.utils.exceptions import BadRequestException, UnauthorizedException


from app.services.otp_service import OtpService


class AuthService:
    def __init__(self, db: Session):
        self.db = db
        self.user_repo = UserRepository(db)

    def register(self, payload: UserCreate) -> TokenResponse:
        """Verify email OTP check, hash password, create User record, and issue JWT tokens."""
        if self.user_repo.get_by_email(payload.email):
            raise BadRequestException("An account with this email already exists")

        # Verify email OTP was completed
        if not OtpService(self.db).is_email_verified(payload.email):
            raise BadRequestException("Please verify your email address using OTP before completing sign up.")

        # Public registration can only create business_owner or customer accounts.
        role = payload.role if payload.role in (UserRole.BUSINESS_OWNER, UserRole.CUSTOMER) else UserRole.CUSTOMER

        user = User(
            full_name=payload.full_name,
            email=payload.email,
            hashed_password=hash_password(payload.password),
            phone=payload.phone,
            role=role,
        )
        user = self.user_repo.create(user)
        return self._build_token_response(user)

    def login(self, email: str, password: str) -> TokenResponse:
        """Validate user credentials against Bcrypt password hash and return JWT tokens."""
        user = self.user_repo.get_by_email(email)
        if not user or not verify_password(password, user.hashed_password):
            raise UnauthorizedException("Invalid email or password")
        if not user.is_active:
            raise UnauthorizedException("This account has been deactivated")
        return self._build_token_response(user)

    def refresh_access_token(self, refresh_token: str) -> AccessTokenResponse:
        """Verify JWT refresh token signature and return a newly issued short-lived access token."""
        payload = decode_token(refresh_token)
        if not payload or payload.get("type") != "refresh":
            raise UnauthorizedException("Invalid or expired refresh token")
        try:
            user_id = uuid.UUID(payload.get("sub"))
        except (ValueError, TypeError, AttributeError):
            raise UnauthorizedException("Invalid or expired refresh token")
        user = self.user_repo.get(user_id)
        if not user or not user.is_active:
            raise UnauthorizedException("Invalid or expired refresh token")
        access_token = create_access_token(str(user.id), extra_claims={"role": user.role.value})
        return AccessTokenResponse(access_token=access_token)

    def change_password(self, user: User, current_password: str, new_password: str) -> None:
        """Verify existing password and update hashed password attribute."""
        if not verify_password(current_password, user.hashed_password):
            raise BadRequestException("Incorrect current password")
        user.hashed_password = hash_password(new_password)
        user.must_change_password = False
        self.db.commit()

    def _build_token_response(self, user: User) -> TokenResponse:
        """Helper method to issue JWT access and refresh token pair for a user."""
        access_token = create_access_token(str(user.id), extra_claims={"role": user.role.value})
        refresh_token = create_refresh_token(str(user.id))
        return TokenResponse(access_token=access_token, refresh_token=refresh_token, user=user)
