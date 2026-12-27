# 📘 BookFlow — Enterprise Policy & Governance Document

> **Document Title**: Enterprise Policy & Governance Standard  
> **Platform Scope**: BookFlow Real-Time Appointment & Live Queue Management Ecosystem  
> **Document Owner**: Mr. Abhijeet Subhash Khanzode  
> **Version**: 1.0 (Enterprise Release)  
> **Effective Date**: August 18, 2026  
> **Classification**: Confidential / Enterprise Governance Standard  

---

> **EXECUTIVE MANDATE**: This Policy Document governs the operational standards, security protocols, and data integrity guidelines for the BookFlow ecosystem. It provides mandatory guidelines for Business Owners, Staff Members, and Customers to ensure transparent, spam-free, and real-time appointment booking and queue tracking.

---

## 📌 1. Executive Summary & Scope

### **1.1 Purpose of the Document**
BookFlow is engineered to eliminate physical waiting room congestion, eliminate unannounced specialist delays, and provide verifiable, real-time digital token tracking. This policy establishes binding standards for service level agreements (SLAs), user authentication, queue ordering, delay transparency, and privacy compliance.

### **1.2 Scope of Applicability**
This policy applies to all stakeholders accessing or operating within the BookFlow platform:
- **Business Owners**: Entities registering clinics, consultancies, or service desks to manage appointments.
- **Staff Members**: Specialists, doctors, or operators managing queue status and consultation desks.
- **Customers / Patients**: Individuals booking appointments and tracking live token queues.
- **System Administrators**: Operators maintaining backend services, PostgreSQL databases, and SMTP servers.

---

## 🔐 2. User Account & Authentication Governance

### **2.1 Real-Time Email OTP Verification Policy**
To enforce zero-spam registration, all new accounts (Business Owners, Customers, Staff) must successfully pass a real-time 6-digit Email OTP verification check via Gmail SMTP (TLS encrypted port 587) prior to database record creation.
- **OTP Expiration**: OTP codes expire exactly **10 minutes (600 seconds)** after generation.
- **Backend Enforcement**: `AuthService.register()` strictly rejects account requests without prior verified OTP records.

### **2.2 Password Security Standards**
All credentials are securely hashed using **Bcrypt** with adaptive salting. Plaintext passwords are never stored or logged in system stdout.

### **2.3 Role-Based Access Control (RBAC) & JWT Tokens**
BookFlow enforces strict Role-Based Access Control via JSON Web Tokens (JWT). Authorization headers (`Bearer <token>`) are required for protected endpoints.

| Token Type | Expiration Window | Primary Function |
|---|---|---|
| **Access Token** | 60 Minutes | Bearer token for API authorization & RBAC checks. |
| **Refresh Token** | 30 Days | Silent automatic token issuance via `/api/v1/auth/refresh`. |

---

## 📅 3. Appointment Booking & Scheduling Policy

### **3.1 Time Slot Calculation & Overlap Prevention**
Appointments must be scheduled within declared business working hours. To guarantee zero double-bookings, BookFlow acquires transactional row locks (`with_for_update()`) on the SQLAlchemy database session during booking.
- **Past Booking Prohibition**: Appointments cannot be booked for past timestamps.
- **Customer Overlap Guard**: A customer cannot hold overlapping appointments across multiple businesses.

### **3.2 Rescheduling & Cancellation Governance**
Customers may cancel pending or confirmed appointments at any time. When cancelled, the system requires a mandatory cancellation reason log and updates the record status to `CANCELLED`.

---

## 🎟️ 4. Digital Live Token Queue & Desk Operations Policy

### **4.1 Sequential Token Assignment**
Upon customer check-in, BookFlow assigns a unique, sequential daily token number (`#1`, `#2`, `#3`, ...). Token numbers reset at 00:00 UTC daily for each business.

### **4.2 Live Desk State Machine**
Business owners and staff control queue progression through four standardized desk state transitions:

| Action Command | Target Queue Status | System Response & Audio Trigger |
|---|---|---|
| 📢 **Call Next Token** | `CALLED` | Invokes next waiting patient. Triggers Web Audio Chime Sound 🔔. |
| ▶️ **Start Serving** | `IN_PROGRESS` | Marks consultation active. Sets `served_at` timestamp. |
| ✅ **Complete Consultation** | `DONE` | Marks appointment completed. Triggers Success Sound ✨. |
| ✕ **Skip Token** | `SKIPPED` | Cancels no-show token. Triggers Alert Warning Sound ⚠️. |

### **4.3 Absent Customer & Token Skipping Governance**
If a customer fails to report when their token is called, the desk operator MUST execute `Skip Token`. The system immediately transitions the token to `SKIPPED`, sets `status = CANCELLED`, logs the cancellation reason (`'Skipped by business desk — Customer was absent'`), and auto-unmounts the live tracking card from the customer portal.

---

## 🩺 5. Live Staff Availability & Delay Transparency Policy

### **5.1 Staff Live Status Classification**
All working staff members must maintain accurate live status indicators on the business queue desk:

| Live Status Indicator | Operational Definition |
|---|---|
| 🟢 **Available** | Staff is at desk and actively accepting waiting token consultations. |
| ☕ **On Break** | Staff is temporarily away on break. New turn calls are paused. |
| 🔴 **Offline** | Staff has concluded working shift or is off-duty. |
| ⚠️ **Delayed (+X mins)** | Staff is running behind schedule. Delay minutes & note published to customers. |

### **5.2 Mandatory Delay Disclosure Protocol**
If a specialist encounters a schedule delay exceeding 10 minutes, they are required to publish an updated delay window via `PATCH /queue/staff/{id}/status`. BookFlow automatically factors staff delay minutes into the customer's `Est. Wait Time` formula: `(Waiting Count × Avg Consultation) + Staff Delay`.

---

## 🛡️ 6. Data Privacy, Security & Compliance Standards

### **6.1 PII Protection & Customer Anonymization**
To comply with data privacy standards (GDPR / Digital Personal Data Protection Act), public customer views never expose full patient names or contact information of other queue participants. Only the individual customer can view their own token position via `/api/v1/queue/my-position/{appointment_id}`.

### **6.2 Permanent 3-Tier Cascade Erasure Policy**
When a customer profile deletion is requested in CRM, BookFlow executes an atomic 3-tier cascade erasure:
1. **Tier 1**: Deletes all associated `Appointment` database records.
2. **Tier 2**: Deletes the `Customer` profile record.
3. **Tier 3**: Deletes the linked auth `User` record from the users table.

---

## ⚙️ 7. Service Level Agreements (SLA) & Governance

### **7.1 Target Availability SLA**
BookFlow targets a **99.9% API uptime SLA** for core endpoint operations. Real-time customer polling is optimized with a **2000ms (2-second)** auto-sync window.

### **7.2 Policy Compliance & Approval Sign-Off**

| Role / Entity | Name & Details | Status |
|---|---|---|
| **Lead Architect & Director** | Mr. Abhijeet Subhash Khanzode | **APPROVED & ACTIVE** |
| **Governance Committee** | BookFlow Engineering & Operational Board | **APPROVED & ACTIVE** |

---

*Document Generated Automatically by BookFlow Policy Engine on August 18, 2026.*
