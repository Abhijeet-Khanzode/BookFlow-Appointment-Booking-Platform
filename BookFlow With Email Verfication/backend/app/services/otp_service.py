import os
import random
import smtplib
from datetime import datetime, timedelta
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from typing import Optional

from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.email_verification import EmailVerification
from app.models.user import User
from app.schemas.otp import OtpResponse, VerifyOtpResponse
from app.utils.exceptions import BadRequestException


class OtpService:
    def __init__(self, db: Session):
        self.db = db

    def send_otp(self, email: str) -> OtpResponse:
        """Generate a random 6-digit OTP, store/update record in email_verifications table, and send HTML email via Gmail SMTP."""
        email = email.strip().lower()

        # Check if user already exists
        existing_user = self.db.query(User).filter(User.email == email).first()
        if existing_user:
            raise BadRequestException("An account with this email address already exists. Please sign in.")

        # Generate 6-digit OTP code
        otp_code = f"{random.randint(100000, 999999)}"
        expires_at = datetime.utcnow() + timedelta(minutes=10)

        # Upsert EmailVerification record
        record = self.db.query(EmailVerification).filter(EmailVerification.email == email).first()
        if not record:
            record = EmailVerification(
                email=email,
                otp_code=otp_code,
                expires_at=expires_at,
                is_verified=False,
            )
            self.db.add(record)
        else:
            record.otp_code = otp_code
            record.expires_at = expires_at
            record.is_verified = False

        self.db.commit()

        # Send Email via SMTP if configured, else console log
        self._dispatch_otp_email(email, otp_code)

        # Return response without leaking sensitive OTP code
        return OtpResponse(
            message=f"Verification OTP code sent to {email}",
            expires_in_seconds=600,
            debug_otp=None,
        )

    def verify_otp(self, email: str, otp_code: str) -> VerifyOtpResponse:
        """Validate user-entered 6-digit OTP code against expiry and set is_verified flag to True."""
        email = email.strip().lower()
        otp_code = otp_code.strip()

        record = self.db.query(EmailVerification).filter(EmailVerification.email == email).first()
        if not record:
            raise BadRequestException("No OTP verification record found. Please click 'Send OTP' first.")

        if record.expires_at < datetime.utcnow():
            raise BadRequestException("OTP verification code has expired. Please request a new OTP.")

        if record.otp_code != otp_code:
            raise BadRequestException("Invalid OTP code. Please check your email and enter the correct 6-digit code.")

        record.is_verified = True
        self.db.commit()

        return VerifyOtpResponse(
            message="Email verified successfully!",
            is_verified=True,
        )

    def is_email_verified(self, email: str) -> bool:
        """Check if an email address has been successfully verified via OTP within valid timeframe."""
        email = email.strip().lower()
        record = self.db.query(EmailVerification).filter(EmailVerification.email == email).first()
        if not record:
            return False
        # Allow verification valid within 1 hour of OTP check
        return record.is_verified and record.expires_at > (datetime.utcnow() - timedelta(hours=1))

    def _dispatch_otp_email(self, email: str, otp_code: str) -> None:
        """Dispatch HTML formatted OTP verification email using Python smtplib over Gmail SMTP:587 TLS."""
        sender_email = (
            settings.SMTP_EMAIL
            or settings.SMTP_USER
            or settings.EMAILS_FROM_EMAIL
            or os.getenv("SMTP_EMAIL", "")
            or os.getenv("SMTP_USER", "")
        ).strip()
        sender_password = (
            settings.SMTP_PASSWORD
            or os.getenv("SMTP_PASSWORD", "")
        ).strip()
        smtp_host = (settings.SMTP_HOST or os.getenv("SMTP_HOST", "smtp.gmail.com")).strip()
        smtp_port = settings.SMTP_PORT or os.getenv("SMTP_PORT", 587)

        print(f"\n==================================================")
        print(f" 📧 [EMAIL OTP DISPATCH] -> {email}")
        print(f" ⏳ EXPIRES IN: 10 minutes")

        if sender_email and sender_password:
            try:
                print(f" 🚀 Connecting to Gmail SMTP ({smtp_host}:{smtp_port}) via {sender_email}...")
                msg = MIMEMultipart("alternative")
                msg["Subject"] = f"{otp_code} is your BookFlow Email Verification Code"
                msg["From"] = f"BookFlow Verification <{sender_email}>"
                msg["To"] = email

                html_content = f"""
                <!DOCTYPE html>
                <html>
                <body style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f4f7f6; margin: 0; padding: 20px;">
                    <div style="max-width: 520px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 15px rgba(0,0,0,0.08); border: 1px solid #e2e8f0;">
                        <div style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); padding: 25px; text-align: center;">
                            <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-weight: 700; letter-spacing: -0.5px;">BookFlow</h1>
                            <p style="color: #94a3b8; margin: 5px 0 0 0; font-size: 13px;">Real-Time Appointment & Queue Ecosystem</p>
                        </div>
                        <div style="padding: 30px 25px;">
                            <h2 style="color: #1e293b; font-size: 18px; margin-top: 0;">Verify Your Email Address</h2>
                            <p style="color: #475569; font-size: 14px; line-height: 1.6;">
                                Thank you for signing up with BookFlow! Please use the 6-digit verification code below to verify your email address and activate your account.
                            </p>
                            
                            <div style="background: linear-gradient(135deg, #ecfdf5 0%, #f0fdf4 100%); border: 2px dashed #10b981; border-radius: 10px; padding: 20px; text-align: center; margin: 25px 0;">
                                <div style="font-size: 11px; text-transform: uppercase; tracking: 1px; color: #047857; font-weight: 700; margin-bottom: 5px;">Your 6-Digit OTP Code</div>
                                <span style="font-size: 36px; font-weight: 800; letter-spacing: 8px; color: #065f46; font-family: monospace;">{otp_code}</span>
                            </div>

                            <p style="color: #64748b; font-size: 13px; line-height: 1.5;">
                                ⏱️ This verification code is valid for <strong>10 minutes</strong>. Do not share this code with anyone.
                            </p>
                        </div>
                        <div style="background-color: #f8fafc; padding: 15px 25px; text-align: center; border-top: 1px solid #f1f5f9;">
                            <p style="color: #94a3b8; font-size: 11px; margin: 0;">If you did not request this verification code, please ignore this message.</p>
                        </div>
                    </div>
                </body>
                </html>
                """
                msg.attach(MIMEText(html_content, "html"))

                with smtplib.SMTP(smtp_host, int(smtp_port), timeout=12) as server:
                    server.ehlo()
                    server.starttls()
                    server.ehlo()
                    server.login(sender_email, sender_password)
                    server.sendmail(sender_email, [email], msg.as_string())

                print(f" ✅ Real-Time OTP Email delivered successfully to {email}!")
            except Exception as e:
                print(f" ❌ Gmail SMTP Send Failed: {e}")
        else:
            print(f" 💡 Gmail SMTP not configured in .env (Add SMTP_EMAIL and SMTP_PASSWORD to send live emails).")

        print(f"==================================================\n")
