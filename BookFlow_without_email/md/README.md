# BookFlow

**One Appointment Platform for Every Business.**

BookFlow is a full-stack appointment scheduling SaaS built for multi-business use — clinics,
doctors, salons, gyms, coaches, lawyers, consultants, photographers, freelancers, pet clinics,
and more. Each business owner runs an independent workspace with their own staff, services,
customers, and appointments.

---

## Tech Stack

**Backend**
- Python 3.11+
- FastAPI
- SQLAlchemy 2.0 (ORM)
- PostgreSQL
- JWT authentication (access + refresh tokens)
- Pydantic v2 (validation)

**Frontend**
- React 18
- Vite
- React Router v6
- Axios
- Tailwind CSS

No Docker, Redis, Celery, RabbitMQ, Kubernetes, microservices, or GraphQL — deliberately kept
simple to run and deploy.

---

## Architecture

Clean, layered architecture on the backend:

```
routers/       -> HTTP layer: request/response, dependency injection, no business logic
services/      -> Business logic, validation rules, orchestration
repositories/  -> Data access layer, all SQLAlchemy queries live here
schemas/       -> Pydantic request/response contracts
models/        -> SQLAlchemy ORM models
core/          -> config, database session, security (JWT/hashing), auth dependencies
utils/         -> shared enums and exception types
```

Each router depends only on services. Each service depends only on repositories. Repositories
are the only layer that touches SQLAlchemy `Session` queries directly. This keeps business rules
(like double-booking prevention) unit-testable and independent of the web framework.

---

## Roles & Permissions

| Role            | Capabilities                                                        |
|-----------------|-----------------------------------------------------------------------|
| `super_admin`   | Reserved for platform-level administration                          |
| `business_owner`| Full control of their business: staff, services, customers, appointments, settings |
| `staff`         | Views and manages appointments/customers/services for their business |
| `customer`      | Self-service account (business owners add them as customer records to book) |

Authorization is enforced with FastAPI dependencies (`require_roles`, `get_current_business`) —
a business owner or staff member's business context is resolved automatically from their JWT,
so the API never trusts a client-supplied business ID for scoping.

---

## Core Features

- **Auth**: register, login, JWT access + refresh tokens, password hashing (bcrypt), protected
  routes, role-based authorization.
- **Business management**: profile, logo URL, address, contact info, timezone, working hours
  (per-day open/close/closed), default appointment duration, booking buffer.
- **Staff**: CRUD, active/inactive toggling, per-staff working hours, assigned services
  (many-to-many).
- **Services**: CRUD with name, description, duration, price, active status.
- **Customers**: CRUD, search by name/email/phone, booking history per customer.
- **Appointments**: book, reschedule, cancel, status transitions (pending, confirmed,
  completed, cancelled, no_show), notes, **double-booking prevention** (a staff member can't
  have two overlapping active appointments — enforced at the service layer with a real overlap
  query, not just a UI check).
- **Dashboard**: today's appointments, upcoming appointments, completed/cancelled counts,
  recent customers, revenue from completed appointments.
- **Settings**: working hours editor, default appointment duration, booking buffer.
- **API docs**: Swagger UI at `/api/docs`, ReDoc at `/api/redoc`.

---

## Getting Started

### Prerequisites
- Python 3.11+
- Node.js 18+
- PostgreSQL 14+ running locally (or accessible via `DATABASE_URL`)

### 1. Backend setup

```bash
cd backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt

cp .env.example .env
# Edit .env and set DATABASE_URL to your Postgres connection string, and change SECRET_KEY.

# Create the database (adjust to your Postgres setup)
createdb bookflow_db

# Start the API (tables are created automatically on startup)
uvicorn app.main:app --reload --port 8000
```

The API is now running at `http://localhost:8000`. Swagger docs: `http://localhost:8000/api/docs`.

### 2. Frontend setup

```bash
cd frontend
npm install
npm run dev
```

The app runs at `http://localhost:5173` and proxies `/api` requests to `http://localhost:8000`
(see `vite.config.js`).

### 3. Using the app

1. Go to `http://localhost:5173/register` and create a **business owner** account.
2. You'll be routed to onboarding to create your business profile.
3. From the dashboard, add **Services** first, then **Staff**, then **Customers**.
4. Book appointments from the **Appointments** page. Try booking the same staff member at an
   overlapping time to see the double-booking prevention in action (returns HTTP 409).
5. Staff accounts (created from the Staff page) can log in independently and manage
   appointments/customers/services for that business, but cannot manage staff or settings.

---

## Project Structure

```
bookflow/
├── backend/
│   ├── app/
│   │   ├── core/            # config, database, security, dependencies
│   │   ├── models/          # SQLAlchemy models
│   │   ├── schemas/         # Pydantic schemas
│   │   ├── repositories/    # data access layer
│   │   ├── services/        # business logic
│   │   ├── routers/         # FastAPI routers
│   │   ├── utils/           # enums, exceptions
│   │   └── main.py          # FastAPI app entrypoint
│   ├── requirements.txt
│   └── .env.example
└── frontend/
    ├── src/
    │   ├── api/              # axios client + resource API modules
    │   ├── components/       # reusable UI + feature components
    │   ├── context/          # AuthContext, BusinessContext
    │   ├── layouts/          # AuthLayout, DashboardLayout
    │   ├── pages/            # route-level pages
    │   ├── App.jsx
    │   └── main.jsx
    ├── package.json
    ├── vite.config.js
    └── tailwind.config.js
```

---

## Double-Booking Prevention

Appointment creation and rescheduling both call `AppointmentService._assert_no_overlap`, which
queries for any **active** (`pending` or `confirmed`) appointment for the same staff member where
`existing.start_time < new.end_time AND existing.end_time > new.start_time`. If any match is
found, the API returns `409 Conflict` before the appointment is written. This is enforced
server-side regardless of what the frontend sends, so it holds even under concurrent requests
from different clients.

---

## Notes on Scope

This is a complete, working reference implementation covering every module requested: auth,
business management, staff, services, customers, appointments, dashboard, and settings, with
full CRUD, working relationships, and Swagger documentation. Production hardening you'd likely
add before a real launch: rate limiting, email verification/notifications, file upload storage
for logos (currently a URL field), audit logging, and automated test suites — deliberately left
out to keep this a clean, readable starting point rather than an opaque generated blob.
