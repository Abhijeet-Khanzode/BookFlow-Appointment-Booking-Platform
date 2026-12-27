# 🎙️ BookFlow — Simple Video Introduction Script

---

### 👋 Intro (Speaking Script)

"Hi everyone! My name is Abhijeet Subhash Khanzode &  Welcome to this video. Today, I'm excited to present my project and case study  — **BookFlow**.

---

### 💡 1. What is BookFlow? (Project Introduction)

**BookFlow** is a real-time appointment booking and live queue management system built for service businesses like doctor clinics, legal consultancies, salons, and offices.

We've all faced the frustration of sitting in crowded waiting rooms for hours, not knowing when our turn will come. **BookFlow solves this exact problem.**

- **For Customers**: Customers can search for businesses, book appointments online, and track their **Live Token Number** in real time from their phones. The screen auto-syncs every 2 seconds, showing:
  - Your Token Number
  - Currently Serving Token
  - The number of people Ahead of You
  - Estimated Wait Time
  - Live Staff Status (Available, On Break, or Delayed)

- **For Business Owners**: It provides a complete control desk where businesses can:
  - Business owner can register their business and manage their business like 
  - Call the next customer in line
  - Start and complete consultations
  - Skip absent customers with instant notifications
  - Update live staff delay notes in real-time

---

### ⚙️ 2. Technology Stack Used

I built BookFlow using a modern, fast, and scalable full-stack technology stack:

#### 🔹 **Backend (Python & FastAPI)**
- **FastAPI**: Used for building high-speed asynchronous REST APIs and handling live queue endpoints.
- **PostgreSQL Database**: Serves as the primary database to store all data related to this project
- **SQLAlchemy ORM & Pydantic**: Helps manage database models cleanly and validates all incoming data.
- **Gmail SMTP (`smtplib`)**: Sends real-time 6-digit OTP codes directly to the user's Gmail inbox for secure signup verification.

#### 🔹 **Frontend (React & TailwindCSS)**
- **React 18 & Vite**: Built a responsive Single Page Application (SPA) with fast loading speeds.
- **TailwindCSS**: Styled the entire application with a clean, modern color system optimized for both mobile and desktop views.
- **Axios & JWT Interceptors**: Manages secure login sessions with automatic access token refreshes in the background.

---

### 🚀 Wrap-up
In short, **BookFlow** brings complete transparency to waiting lines, saving time for customers and making business operations smooth and organized. 

Now, let's jump into the live demo!"
