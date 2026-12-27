import uuid
from typing import List, Optional

from sqlalchemy.orm import Session

from app.models.appointment import Appointment
from app.models.business import Business
from app.models.customer import Customer
from app.models.user import User
from app.repositories.appointment_repository import AppointmentRepository
from app.repositories.customer_repository import CustomerRepository
from app.schemas.customer import CustomerCreate, CustomerUpdate
from app.core.security import hash_password
from app.utils.enums import UserRole
from app.utils.exceptions import NotFoundException, BadRequestException


class CustomerService:
    def __init__(self, db: Session):
        self.db = db
        self.repo = CustomerRepository(db)
        self.appointment_repo = AppointmentRepository(db)

    def create_customer(self, business: Business, payload: CustomerCreate) -> Customer:
        """Create a new Customer CRM profile for a business and optionally provision a login User account."""
        data = payload.model_dump()
        default_password = data.pop("default_password", None)

        user_id = None
        if payload.email:
            existing_customer = (
                self.db.query(Customer)
                .filter(Customer.business_id == business.id, Customer.email == payload.email)
                .first()
            )
            if existing_customer:
                raise BadRequestException("A customer with this email already exists in your business")

            existing_user = self.db.query(User).filter(User.email == payload.email).first()
            if existing_user:
                if default_password:
                    raise BadRequestException("An account with this email already exists")
                user_id = existing_user.id
            elif default_password:
                new_user = User(
                    full_name=payload.full_name,
                    email=payload.email,
                    phone=payload.phone,
                    hashed_password=hash_password(default_password),
                    role=UserRole.CUSTOMER,
                    is_active=True,
                    must_change_password=True,
                )
                self.db.add(new_user)
                self.db.commit()
                self.db.refresh(new_user)
                user_id = new_user.id

        customer = Customer(business_id=business.id, user_id=user_id, **data)
        return self.repo.create(customer)

    def list_customers(self, business: Business, search: Optional[str] = None) -> List[Customer]:
        """Fetch all customers belonging to a business with optional search query filter."""
        return self.repo.list_by_business(business.id, search=search)

    def get_customer_or_404(self, business: Business, customer_id: uuid.UUID) -> Customer:
        """Retrieve customer record by ID or raise 404 NotFoundException."""
        customer = self.repo.get(customer_id)
        if not customer or customer.business_id != business.id:
            raise NotFoundException("Customer not found")
        return customer

    def update_customer(self, business: Business, customer_id: uuid.UUID, payload: CustomerUpdate) -> Customer:
        """Update customer details (name, email, phone, notes) in business CRM."""
        customer = self.get_customer_or_404(business, customer_id)
        data = payload.model_dump(exclude_unset=True)

        if "email" in data and data["email"] and data["email"] != customer.email:
            existing = (
                self.db.query(Customer)
                .filter(Customer.business_id == business.id, Customer.email == data["email"], Customer.id != customer.id)
                .first()
            )
            if existing:
                raise BadRequestException("A customer with this email already exists in your business")

        return self.repo.update(customer, data)

    def delete_customer(self, business: Business, customer_id: uuid.UUID) -> None:
        """Permanently delete customer, linked appointments, and associated User auth account in 3-tier cascade."""
        customer = self.get_customer_or_404(business, customer_id)
        user_id = customer.user_id

        # 1. Delete associated appointments permanently from database
        self.db.query(Appointment).filter(Appointment.customer_id == customer.id).delete(synchronize_session=False)

        # 2. Delete customer record permanently
        self.db.delete(customer)
        self.db.commit()

        # 3. Permanently delete linked customer user account from users table
        if user_id:
            user = self.db.query(User).filter(User.id == user_id, User.role == UserRole.CUSTOMER).first()
            if user:
                self.db.delete(user)
                self.db.commit()

    def get_history(self, business: Business, customer_id: uuid.UUID):
        """Fetch past appointment history for a specific customer."""
        customer = self.get_customer_or_404(business, customer_id)
        return self.appointment_repo.list_by_customer(customer.id)
