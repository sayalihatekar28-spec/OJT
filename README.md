# AttendSys — Smart Attendance Management Platform

> A modern, full-stack attendance management system designed for educational institutions. Built with Vanilla JS on the frontend and Java Spring Boot on the backend, AttendSys streamlines the entire attendance lifecycle — from marking and tracking to reporting and alerts.

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Login Credentials](#login-credentials)
- [API Endpoints](#api-endpoints)(#Application Program Interface)
- [Roles & Permissions](#roles--permissions)
- [Database Schema](#database-schema)
- [How It Works](#how-it-works)
- [Known Limitations](#known-limitations)

---

## Overview

AttendSys is a web-based attendance management platform built for colleges and training institutes. It supports three distinct roles — **Admin**, **Teacher**, and **Student** — each with their own dedicated dashboard and set of capabilities.

The system was designed with simplicity and speed in mind. The frontend runs entirely in the browser using plain HTML, CSS, and JavaScript with no build tools or frameworks required. The backend is a RESTful API built with Spring Boot that handles authentication, data persistence, and business logic. Data is stored in MySQL and secured using JWT tokens with BCrypt password hashing.

On first launch, the system automatically seeds demo data including users, subjects, a weekly schedule, and 10 days of attendance history — so you can explore all features immediately without any manual setup.

---

## Features

### Admin
- Dashboard overview showing total students, teachers, subjects, and pending requests at a glance
- Add and delete student and teacher accounts with role-based access
- Create subjects and assign them to specific teachers
- Build and manage the weekly lecture schedule with time slots per subject
- View a full system-wide attendance report filterable by subject
- Access the analytics dashboard with live charts, weekly trends, and low-attendance alerts

### Teacher
- View today's scheduled lectures with start and end times
- Mark attendance for any subject on any date with bulk present/absent toggles
- Review and approve or reject student attendance requests with optional notes
- View a detailed attendance report for all students across their subjects
- Access student analytics with monthly bar charts and subject-wise radar charts

### Student
- Overview card showing attendance percentage per subject with color-coded status
- Today's schedule with live lecture status (Upcoming / Ongoing / Completed)
- Full attendance record table with subject filter
- Send attendance correction requests directly to the teacher for missed lectures
- Track the status of all submitted requests (Pending / Approved / Rejected)
- Detailed report with subject-wise breakdown, overall progress bar, and shortage warning
- Deep analytics page with monthly trend graph and subject radar chart

### Platform-wide
- JWT-based login with BCrypt password hashing — no plain text passwords stored
- LocalStorage seed data ensures the frontend works even without the backend running
- Responsive layout that adapts to different screen sizes
- Animated UI with glassmorphism cards, gradient buttons, and smooth transitions
- Toast notifications for all user actions
- Chart.js powered visualizations for attendance trends and distributions
- Low attendance alerts for students below 75% threshold
- Attendance export to CSV, PDF, and print

---

## Tech Stack

| Layer      | Technology                          |
|------------|-------------------------------------|
| Frontend   | HTML5, CSS3, Vanilla JavaScript     |
| Charts     | Chart.js 4.4                        |
| Backend    | Java 25, Spring Boot 3.4            |
| Security   | Spring Security, JWT (jjwt 0.11.5)  |
| Database   | MySQL 8.0                           |
| ORM        | Spring Data JPA / Hibernate         |
| Build Tool | Apache Maven 3.9                    |

The frontend intentionally avoids frameworks like React or Vue to keep the project lightweight and easy to understand. All pages are plain HTML files that can be opened directly in a browser. The backend follows a standard layered architecture — Controller → Service → Repository → Entity — making it straightforward to extend.

---

## Project Structure

```
OJT/
├── pages/                        # All HTML pages
│   ├── index.html                # Login page
│   ├── dashboard.html            # Student dashboard
│   ├── teacher.html              # Teacher dashboard
│   ├── admin.html                # Admin dashboard
│   ├── analytics.html            # Analytics (admin)
│   ├── student-analytics.html    # Deep analytics (student/teacher)
│   ├── report.html               # Full attendance report
│   ├── low-attendance.html       # Low attendance alerts
│   └── control-panel.html        # Admin control panel
│
├── js/                           # JavaScript files
│   ├── db/
│   │   ├── db.js                 # Core localStorage DB + seed data
│   │   ├── db.admin.js           # Admin-specific DB operations
│   │   ├── db.student.js         # Student-specific DB operations
│   │   └── db.teacher.js         # Teacher-specific DB operations
│   ├── admin.js                  # Admin dashboard logic
│   ├── student.js                # Student dashboard logic
│   ├── teacher.js                # Teacher dashboard logic
│   ├── analytics.js              # Analytics page logic
│   ├── student-analytics.js      # Student analytics logic
│   ├── report.js                 # Report page logic
│   ├── low-attendance.js         # Low attendance logic
│   ├── common.js                 # Shared utilities, auth helpers
│   ├── script.js                 # Global scripts
│   └── ui.js                     # UI components, animations
│
├── css/
│   ├── style.css                 # Main stylesheet
│   └── ui.css                    # UI components stylesheet
│
└── backend/                      # Spring Boot backend
    ├── pom.xml
    └── src/main/java/com/attendsys/
        ├── AttendSysApp.java             # Main entry point
        ├── model/
        │   ├── User.java                 # User entity (admin/teacher/student)
        │   ├── Subject.java              # Subject entity
        │   ├── Schedule.java             # Lecture schedule entity
        │   ├── Attendance.java           # Attendance record entity
        │   └── AttendanceRequest.java    # Attendance request entity
        ├── repository/                   # Spring Data JPA interfaces
        ├── service/                      # Business logic layer
        ├── controller/                   # REST API controllers
        ├── security/                     # JWT filter, config, utility
        ├── config/
        │   └── DataSeeder.java           # Seeds default data on first run
        └── resources/
            ├── application.properties    # DB config, JWT secret, port
            ├── schema.sql                # MySQL schema reference
            └── resync.sql                # Reset + resync DB script
```

---

## Getting Started

### Prerequisites

Before running the project, make sure you have the following installed:

- **Java 25** — [Download from Eclipse Adoptium](https://adoptium.net)
- **Apache Maven 3.9** — Located at `C:\Maven\apache-maven-3.9.14` on this machine
- **MySQL 8.0** — Must be running on port 3306

### 1. Database Setup

MySQL will auto-create the `attendsys` database on first run thanks to the `createDatabaseIfNotExist=true` flag in the config. You don't need to create it manually.

If you prefer to create it manually:
```sql
CREATE DATABASE attendsys;
```

### 2. Configure Database Password

Open `backend/src/main/resources/application.properties` and update:
```properties
spring.datasource.password=yourpassword
```

### 3. Start the Backend

```powershell
cd backend
mvn spring-boot:run
```

The first run will download all Maven dependencies which takes 2–5 minutes depending on your internet speed. Every subsequent run starts in about 5–10 seconds. You'll know it's ready when you see:

```
Started AttendSysApp in X.XXX seconds (process running for X.XXX)
```

The backend API is now live at `http://localhost:8080`.

### 4. Open the Frontend

Simply open `pages/index.html` in your browser. No web server or build step is needed. The frontend communicates with the backend at `http://localhost:8080/api`.

### Stop the Server

Press `Ctrl + C` in the terminal where the backend is running.

If the port is still occupied after stopping:
```powershell
netstat -ano | findstr :8080
taskkill /PID <PID_NUMBER> /F
```

### Reset the Database

If you want to wipe all data and start fresh, run the reset script in MySQL:
```powershell
mysql -u root -p attendsys < backend/src/main/resources/resync.sql
```
Then restart the backend — the seeder will repopulate everything automatically.

---

## Login Credentials

All demo accounts are seeded automatically on first run. Passwords are stored as BCrypt hashes in MySQL.

| Role    | Full Name      | Username  | Password   |
|---------|----------------|-----------|------------|
| Admin   | Administrator  | `admin`   | `admin123` |
| Teacher | Prof. Kumar    | `teacher` | `pass123`  |
| Teacher | Prof. Meena    | `meena`   | `pass123`  |
| Student | Amit Sharma    | `student` | `pass123`  |
| Student | Priya Singh    | `priya`   | `pass123`  |
| Student | Rahul Verma    | `rahul`   | `pass123`  |

All credentials are also clickable on the login page for quick access during development and testing.

---

## API Endpoints

All endpoints except `/api/auth/login` require the `Authorization: Bearer <token>` header. The token is returned on successful login and stored in `sessionStorage`.

### Auth
| Method | Endpoint          | Body                              | Description        |
|--------|-------------------|-----------------------------------|--------------------|
| POST   | `/api/auth/login` | `{username, password, role}`      | Login, returns JWT |

### Users
| Method | Endpoint              | Description          |
|--------|-----------------------|----------------------|
| GET    | `/api/users`          | Get all users        |
| GET    | `/api/users/students` | Get all students     |
| GET    | `/api/users/teachers` | Get all teachers     |
| POST   | `/api/users/students` | Add new student      |
| POST   | `/api/users/teachers` | Add new teacher      |
| DELETE | `/api/users/{id}`     | Delete user by ID    |

### Subjects
| Method | Endpoint                     | Description             |
|--------|------------------------------|-------------------------|
| GET    | `/api/subjects`              | Get all subjects        |
| GET    | `/api/subjects/teacher/{id}` | Get subjects by teacher |
| POST   | `/api/subjects`              | Add subject             |
| DELETE | `/api/subjects/{id}`         | Delete subject          |

### Attendance
| Method | Endpoint                                            | Description                    |
|--------|-----------------------------------------------------|--------------------------------|
| POST   | `/api/attendance/mark`                              | Mark bulk attendance           |
| GET    | `/api/attendance/student/{id}`                      | Get student's full attendance  |
| GET    | `/api/attendance/subject/{id}/date/{date}`          | Get attendance by subject+date |
| GET    | `/api/attendance/pct/student/{id}/subject/{id}`     | Get attendance percentage      |
| GET    | `/api/attendance/report`                            | Full report for admin          |

### Requests
| Method | Endpoint                             | Description                   |
|--------|--------------------------------------|-------------------------------|
| POST   | `/api/requests`                      | Student sends request         |
| GET    | `/api/requests/student/{id}`         | Get student's requests        |
| GET    | `/api/requests/teacher/{id}/pending` | Get teacher's pending requests|
| PUT    | `/api/requests/{id}/resolve`         | Approve or reject request     |
| GET    | `/api/requests/stats`                | Get pending count             |

---

## Roles & Permissions

Each role has a dedicated dashboard and a specific set of allowed actions. The backend enforces authentication on all routes. Role-based access control is handled on the frontend by checking the `role` field in the session.

| Feature                    | Admin | Teacher | Student |
|----------------------------|:-----:|:-------:|:-------:|
| View analytics dashboard   | ✅    | ❌      | ❌      |
| Manage users               | ✅    | ❌      | ❌      |
| Manage subjects            | ✅    | ❌      | ❌      |
| Manage lecture schedule    | ✅    | ❌      | ❌      |
| Mark attendance            | ❌    | ✅      | ❌      |
| Approve / reject requests  | ❌    | ✅      | ❌      |
| View own attendance        | ❌    | ❌      | ✅      |
| Send attendance request    | ❌    | ❌      | ✅      |
| View full report           | ✅    | ✅      | ✅      |
| View low attendance alerts | ✅    | ✅      | ✅      |
| View student analytics     | ❌    | ✅      | ✅      |

---

## Database Schema

The database consists of five tables. Foreign key constraints ensure referential integrity — deleting a user cascades to their attendance records and requests.

```
users                         subjects
─────────────────────         ──────────────────────
id           BIGINT PK        id           BIGINT PK
name         VARCHAR          name         VARCHAR
username     VARCHAR UNIQUE   teacher_id   FK → users.id
password     VARCHAR (BCrypt) created_at   TIMESTAMP
role         ENUM
roll_number  VARCHAR
specialization VARCHAR

schedule                      attendance
──────────────────────        ──────────────────────────────
id           BIGINT PK        id           BIGINT PK
subject_id   FK → subjects    student_id   FK → users.id
day_of_week  INT (0–6)        subject_id   FK → subjects.id
start_time   TIME             date         DATE
end_time     TIME             status       ENUM (PRESENT/ABSENT)
                              marked_at    TIMESTAMP
                              UNIQUE (student_id, subject_id, date)

attendance_requests
───────────────────────────────────────
id           BIGINT PK
student_id   FK → users.id
subject_id   FK → subjects.id
teacher_id   FK → users.id
date         DATE
status       ENUM (PENDING/APPROVED/REJECTED)
teacher_note VARCHAR
created_at   TIMESTAMP
resolved_at  TIMESTAMP
```

---

## How It Works

### Authentication Flow
1. User enters credentials on the login page and selects their role
2. Frontend sends a POST request to `/api/auth/login`
3. Backend verifies credentials against MySQL using BCrypt
4. On success, a JWT token is returned along with user details
5. The token is stored in `sessionStorage` and sent as a Bearer header on all subsequent API calls
6. The frontend also maps the backend user to the localStorage seed data by matching usernames, ensuring all dashboard data loads correctly

### Attendance Marking Flow
1. Teacher selects a subject and date, then clicks "Load Students"
2. All students are listed with Present/Absent toggles
3. Teacher sets each student's status and clicks "Save Attendance"
4. Frontend sends a bulk mark request to `/api/attendance/mark`
5. Backend upserts each record — updates if exists, inserts if new

### Attendance Request Flow
1. Student sees a missed lecture on their Today's Schedule or Request Attendance page
2. Student submits a request for that subject and date
3. Request appears in the teacher's Pending Requests tab
4. Teacher reviews and clicks Approve or Reject with an optional note
5. If approved, the backend automatically marks that student's attendance as PRESENT
6. Student can see the updated status in their My Requests tab

### Data Seeding
On the very first run, `DataSeeder.java` checks if any users exist in MySQL. If not, it inserts all demo users, subjects, schedule slots, and 10 days of randomized attendance history. This runs automatically — no manual SQL needed.

---

## Known Limitations

- The frontend still uses localStorage as the primary data source for dashboards. The backend is used for authentication and will be the full data source in future iterations.
- No email notifications are sent for low attendance alerts — the notify button logs to the UI only.
- The face recognition camera feature on the AI Attendance page was a placeholder and has been removed.
- No pagination on attendance tables for very large datasets.
- JWT tokens do not refresh automatically — users need to log in again after the token expires (24 hours).
