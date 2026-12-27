from typing import Optional
from pydantic import BaseModel, EmailStr, Field


class SendOtpRequest(BaseModel):
    email: EmailStr = Field(..., description="Email address to send verification OTP to")


class VerifyOtpRequest(BaseModel):
    email: EmailStr = Field(..., description="Email address being verified")
    otp_code: str = Field(..., min_length=4, max_length=10, description="OTP code received in email")


class OtpResponse(BaseModel):
    message: str
    expires_in_seconds: int = 600
    debug_otp: Optional[str] = None


class VerifyOtpResponse(BaseModel):
    message: str
    is_verified: bool
