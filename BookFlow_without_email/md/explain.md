# 📖 BookFlow — Complete Project Architecture & End-to-End Flow Explanation

Welcome to the comprehensive technical documentation for **BookFlow**. This file explains the complete architecture, database schema, frontend-backend connectivity, and end-to-end user flows in simple, easy-to-understand terms.

---

## 📌 1. Executive Summary & Core Concept

### **What is BookFlow?**
BookFlow is a full-stack, real-time appointment booking and live digital queue tracking ecosystem designed for service-based businesses (medical clinics, legal consultancies, salons, repair centers, corporate desks) and their customers.

### **The Real-World Problem Solved**
- **Physical Waiting Room Anxiety**: Customers sit in crowded waiting rooms without knowing how many people are ahead or when their turn will come.
- **Unannounced Staff Delays**: When a doctor or specialist is delayed by 15-20 minutes, waiting customers are left uninformed.
- **Spam Signups**: Fake user accounts consume appointments and mess up queue numbers.

### **The BookFlow Solution**
- **Live Digital Token Track Card**: Customers track their exact token number, live serving token, waiting count ahead, and estimated wait times from anywhere on their mobile device (with 2-second auto-syncing).
- **Live Staff Availability Badges**: Staff can switch statuses (`🟢 Available`, `☕ On Break`, `🔴 Offline`, or `⚠️ Delayed (+X mins)`) with instant updates sent to all waiting customers.
- **Real-Time Gmail Email OTP**: Real-time 6-digit OTP verification via Direct Authentication ensures 100% verified customer signups.
- **Queue Desk Control**: Business owners can Call Next Token (with Web Audio chime alerts), Start Serving, Complete Consultation, or Skip absent customers.

---

## 📂 2. Directory & File Breakdown

```
bookflow/
├── backend/                  # Python FastAPI Backend
│   ├── app/
│   │   ├── main.py           # Application entrypoint, CORS & Auto-migrations
│   │   ├── core/             # Configuration, Database engine, Security (JWT/Bcrypt)
│   │   ├── models/           # SQLAlchemy DB Models (User, Business, Staff, Service, Appointment, EmailVerification)
│   │   ├── schemas/          # Pydantic v2 Request/Response Data Contracts
│   │   ├── repositories/     # Data Access Layer (SQLAlchemy DB Queries with joinedload)
│   │   ├── services/         # Business Logic Layer (Auth, Queue, OTP, Customer, Staff, Service)
│   │   ├── routers/          # FastAPI REST API Routes (/auth, /queue, /customer-portal, /business, etc.)
│   │   └── utils/            # Enums, Custom Exceptions, Helpers
│   ├── requirements.txt      # Python dependencies (fastapi, uvicorn, sqlalchemy, pydantic, pyjwt, passlib)
│   └── .env                  # Environment Variables (DB URL, Secret Key, SMTP Credentials)
│
└── frontend/                 # React 18 + Vite Frontend
    ├── src/
    │   ├── api/              # Axios API Client (`client.js` with silent JWT refresh interceptors & endpoints)
    │   ├── components/       # Reusable UI Elements (Navbar, Sidebar, Badges, Cards, Timeline, Sound FX)
    │   ├── context/          # React Context (`AuthContext.jsx` for global user session state)
    │   ├── layouts/          # AuthLayout & DashboardLayout
    │   ├── pages/            # Page Views (CustomerHomePage, LiveQueuePage, RegisterPage, LoginPage, Dashboard)
    │   └── utils/            # Web Audio API Sound Generator (`soundFx.js`)
    ├── package.json          # Frontend dependencies (react, react-router-dom, axios, tailwindcss, lucide-react)
    └── vite.config.js        # Vite dev server configuration & /api/v1 proxy rules
```

---

## 🗄️ 3. Database Architecture & ER Diagram

BookFlow uses a normalized PostgreSQL relational database managed via **SQLAlchemy ORM**.

```mermaid
erDiagram
    USER ||--o{ BUSINESS : "owns (1:1)"
    USER ||--o{ CUSTOMER : "profile (1:1)"
    USER ||--o{ STAFF : "profile (1:1)"
    BUSINESS ||--o{ STAFF : "employs (1:N)"
    BUSINESS ||--o{ SERVICE : "offers (1:N)"
    BUSINESS ||--o{ APPOINTMENT : "manages (1:N)"
    CUSTOMER ||--o{ APPOINTMENT : "books (1:N)"
    STAFF ||--o{ APPOINTMENT : "serves (1:N)"

    USER {
        uuid id PK
        string full_name
        string email UK
        string hashed_password
        string role "business_owner | customer | staff"
    }

    BUSINESS {
        uuid id PK
        uuid owner_id FK
        string name
        string business_type
        string phone
        string address
    }

    STAFF {
        uuid id PK
        uuid business_id FK
        uuid user_id FK
        string position
        string current_status "available | delayed | on_break | offline | not_started"
        int delay_minutes
        string status_note
    }

    APPOINTMENT {
        uuid id PK
        uuid business_id FK
        uuid customer_id FK
        uuid staff_id FK
        int token_number
        string queue_status "checked_in | waiting | called | in_progress | done | skipped"
        string status "confirmed | cancelled | completed"
        datetime start_time
    }

    EMAIL_VERIFICATION {
        uuid id PK
        string email
        string otp_code
        datetime expires_at
        boolean is_verified
    }
```

---

## 🔄 4. Complete End-to-End System Flows

---

### 🔹 Flow 1: User Signup with Direct User Registration

```
[User on Signup Page]
        │
        ├─► 1. Enters Email & Details ──► Click "Send OTP"
        │                                      │
        │                                      ▼
        │                      POST /api/v1/auth/send-otp
        │                                      │
        │                                      ▼
        │                    [OtpService generates 6-digit OTP]
        │                    [Saves to email_verifications table]
        │                    [Dispatches Email via Direct Authentication:587]
        │                                      │
        │                                      ▼
        │                         [User receives Inbox Email]
        │                                      │
        ├─► 2. Enters 6-Digit OTP ────► Click "Verify OTP"
        │                                      │
        │                                      ▼
        │                      POST /api/v1/auth/verify-otp
        │                                      │
        │                                      ▼
        │                    [Validates OTP code & expiry]
        │                    [Sets is_verified = True]
        │                    [Returns ✅ Verified Badge]
        │                                      │
        └─► 3. Click "Create Account" ─────────┘
                               │
                               ▼
                   POST /api/v1/auth/register
                               │
                               ▼
        [Verifies is_email_verified == True in DB]
        [Hashes password with Bcrypt]
        [Creates User & Customer / Staff profile]
        [Returns JWT Access Token & Refresh Token]
```

---

### 🔹 Flow 2: Customer Booking & Check-In

1. **Browse & Select**:
   - Customer logs in, lands on `CustomerHomePage.jsx`.
   - Uses the search bar to filter businesses by name, category, or service.
   - Selects a service (e.g., *Contract Review* or *Dental Checkup*) and an available Staff Specialist.
2. **Time Slot Calculation**:
   - React calls `GET /api/v1/customer-portal/businesses/{id}/available-slots?date=YYYY-MM-DD`.
   - Backend calculates slot availability based on existing appointments and staff working hours.
3. **Instant Booking & Token Generation**:
   - Customer submits booking -> `POST /api/v1/customer-portal/appointments`.
   - Backend assigns status `CONFIRMED`, queue status `CHECKED_IN`, and generates a sequential daily token number (e.g. `#4`).

---

### 🔹 Flow 3: Real-Time 2-Second Token Queue Polling Engine

1. **Customer Live Card (`CustomerHomePage.jsx`)**:
   - Mounts `CustomerLiveTokenTrackCard` with `appointment.id`.
   - Triggers `setInterval(fetchPosition, 2000)` running every 2 seconds.
   - Calls `GET /api/v1/queue/my-position/{appointment_id}`.
2. **Backend Queue Calculation (`QueueService.get_my_position`)**:
   - Retrieves waiting tokens ahead of customer (`queue_status == 'waiting' AND token_number < appt.token_number`).
   - Computes average consultation time x waiting count + staff delay minutes = `Est. Wait Time`.
   - Resolves all active staff statuses for the business via `StaffRepository.list_by_business`.
3. **Live UI Reflection**:
   - Customer sees:
     - `Your Token #4`
     - `Now Serving #2`
     - `Ahead of You: 1 patient`
     - `Est. Wait Time: ~15 min`
     - `Staff Status: Priya Mehta 🟢 Available | Rajesh Sharma ⚠️ Delayed (+10m)`

---

### 🔹 Flow 4: Business Desk Operations & Web Audio Sound Alerts

```
[Business Desk Owner on LiveQueuePage]
        │
        ├──► Click "📢 Call Next Token" ──► POST /api/v1/queue/call-next
        │                                        │
        │                                        ├──► Backend sets queue_status = 'called'
        │                                        ├──► Customer view auto-syncs (2s)
        │                                        └──► Web Audio API plays Turn Calling Chime 🔔
        │
        ├──► Click "▶️ Start Serving" ────► POST /api/v1/queue/appointments/{id}/start
        │                                        └──► Sets queue_status = 'in_progress'
        │
        ├──► Click "✅ Complete" ─────────► POST /api/v1/queue/appointments/{id}/complete
        │                                        ├──► Sets queue_status = 'done', status = 'completed'
        │                                        └──► Web Audio API plays Success Sound ✨
        │
        └──► Click "✕ Skip Token" ────────► POST /api/v1/queue/appointments/{id}/skip
                                                 ├──► Sets queue_status = 'skipped', status = 'cancelled'
                                                 ├──► Web Audio API plays Warning Sound ⚠️
                                                 └──► Moves record to Customer's Past Appointments
```

---

### 🔹 Flow 5: Real-Time Staff Status Updates

1. Business Owner on `LiveQueuePage.jsx` selects a staff member (e.g. *Rajesh Sharma*).
2. Sets status to `⚠️ Delayed`, delay minutes to `15`, and note to *"Emergency consultation"*.
3. Clicks **Update Live Status** -> sends `PATCH /api/v1/queue/staff/{staff_id}/status`.
4. Backend updates `Staff` model attributes (`current_status`, `delay_minutes`, `status_note`, `status_updated_at`) and commits to PostgreSQL.
5. Within 2 seconds, all customer phones polling `GET /queue/my-position/{id}` receive the updated status and render:
   - `Rajesh Sharma ⚠️ Delayed (+15m) - Emergency consultation`
   - Estimated wait times automatically adjust by adding the 15-minute staff delay!

---

## 🔗 6. How Frontend & Backend Connect (Architecture Highlights)

### **1. Base Axios Client & Vite Proxy (`frontend/src/api/client.js`)**
- Base URL set to `/api/v1`.
- `vite.config.js` proxies `/api/v1` traffic to `http://localhost:8000`.
- FastAPI backend `app/main.py` enforces `CORSMiddleware` with allowed origins `http://localhost:5173`.

### **2. Automated Request & Silent JWT Refresh Interceptors**
- **Request Interceptor**: Reads `bookflow_access_token` from `localStorage` and automatically attaches `Authorization: Bearer <access_token>` to every HTTP request.
- **Response Interceptor (Silent 401 Retry)**:
  - If access token expires, API returns `401 Unauthorized`.
  - Interceptor catches `401`, pauses pending requests, calls `POST /api/v1/auth/refresh` using `bookflow_refresh_token`.
  - Stores new access token and retries failed original request seamlessly without logging the user out.

### **3. Performance & Query Optimizations**
- **SQLAlchemy `joinedload`**: Eagerly loads related `User`, `Customer`, `Service`, and `Staff` objects in 1 single SQL query to prevent N+1 query performance issues.
- **Stale Closure Fixes in React**: Uses functional state updates in `setInterval` polling hooks to prevent state overwrites.

---

## ⚡ 7. Quick Run Commands

### **1. Start FastAPI Backend**
```bash
cd backend
.venv\Scripts\activate
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```
- Interactive Swagger API Docs: `http://localhost:8000/docs`

### **2. Start React Frontend**
```bash
cd frontend
npm run dev
```
- Web Application: `http://localhost:5173`

---

> **Created & Directed by Mr. Abhijeet Subhash Khanzode ✨**  
> *BookFlow — Elevating appointment booking & queue management to enterprise standards.*
