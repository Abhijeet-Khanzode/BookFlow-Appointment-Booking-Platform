import enum


class UserRole(str, enum.Enum):
    SUPER_ADMIN = "super_admin"
    BUSINESS_OWNER = "business_owner"
    STAFF = "staff"
    CUSTOMER = "customer"


class AppointmentStatus(str, enum.Enum):
    PENDING = "pending"
    CONFIRMED = "confirmed"
    COMPLETED = "completed"
    CANCELLED = "cancelled"
    NO_SHOW = "no_show"


class BusinessType(str, enum.Enum):
    CLINIC = "clinic"
    DOCTOR = "doctor"
    SALON = "salon"
    GYM = "gym"
    COACHING = "coaching"
    LAWYER = "lawyer"
    CONSULTANT = "consultant"
    PHOTOGRAPHER = "photographer"
    FREELANCER = "freelancer"
    PET_CLINIC = "pet_clinic"
    OTHER = "other"


class StaffLiveStatus(str, enum.Enum):
    NOT_STARTED = "not_started"
    AVAILABLE = "available"
    DELAYED = "delayed"
    ON_BREAK = "on_break"
    OFFLINE = "offline"


class QueueStatus(str, enum.Enum):
    WAITING = "waiting"
    CALLED = "called"
    IN_PROGRESS = "in_progress"
    DONE = "done"
    SKIPPED = "skipped"
