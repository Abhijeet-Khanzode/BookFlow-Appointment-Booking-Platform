from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.schemas.auth import LoginRequest, TokenResponse, RefreshRequest, AccessTokenResponse
from app.schemas.user import UserCreate, UserOut, PasswordChange
from app.schemas.otp import SendOtpRequest, VerifyOtpRequest, OtpResponse, VerifyOtpResponse
from app.services.auth_service import AuthService
from app.services.otp_service import OtpService

router = APIRouter(prefix="/api/v1/auth", tags=["Authentication"])


@router.post("/send-otp", response_model=OtpResponse)
def send_otp(payload: SendOtpRequest, db: Session = Depends(get_db)):
    """Generate and dispatch 6-digit OTP code to user's email via Gmail SMTP for signup verification."""
    return OtpService(db).send_otp(payload.email)


@router.post("/verify-otp", response_model=VerifyOtpResponse)
def verify_otp(payload: VerifyOtpRequest, db: Session = Depends(get_db)):
    """Validate 6-digit OTP code against database record and mark email as verified."""
    return OtpService(db).verify_otp(payload.email, payload.otp_code)


@router.post("/register", response_model=TokenResponse, status_code=201)
def register(payload: UserCreate, db: Session = Depends(get_db)):
    """Register new user account after validating email OTP verification status."""
    return AuthService(db).register(payload)


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    """Authenticate user credentials and return JWT access and refresh tokens."""
    return AuthService(db).login(payload.email, payload.password)


@router.post("/refresh", response_model=AccessTokenResponse)
def refresh(payload: RefreshRequest, db: Session = Depends(get_db)):
    """Issue a new JWT access token using a valid refresh token."""
    return AuthService(db).refresh_access_token(payload.refresh_token)


@router.post("/change-password", status_code=200)
def change_password(
    payload: PasswordChange, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    """Update password for currently authenticated user."""
    AuthService(db).change_password(current_user, payload.current_password, payload.new_password)
    return {"message": "Password changed successfully"}


@router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)):
    """Return profile details for the currently logged in user."""
    return current_user
