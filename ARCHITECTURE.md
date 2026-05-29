# 🏗️ System Architecture & Email Flow Diagram

## Email Flow Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                         EMAIL SYSTEM FLOW                           │
└─────────────────────────────────────────────────────────────────────┘

1. APPLICATION SUBMISSION EMAIL
────────────────────────────────
  Candidate                  Django Backend              Gmail SMTP
  ─────────────────────────────────────────────────────────────────
    │
    ├──→ Submit Application
    │     (POST /api/applications/)
    │                          │
    │                          ├──→ applications/services.py
    │                          │    submit_application()
    │                          │
    │                          ├──→ notifications/email_service.py
    │                          │    send_application_submitted_email()
    │                          │
    │                          └──→ smtp.gmail.com:587
    │                               TLS Connection
    │
    └─────────────────────────────────────────→ Inbox (Confirmation Email)


2. APPLICATION STATUS CHANGE EMAIL
───────────────────────────────────
  Recruiter/HM           Django Backend              Gmail SMTP        Candidate
  ─────────────────────────────────────────────────────────────────────────
    │
    ├──→ Update Status
    │     (PATCH /api/applications/{id}/status)
    │                          │
    │                          ├──→ applications/services.py
    │                          │    update_application_status()
    │                          │
    │                          ├──→ Determine Status
    │                          │    (Shortlisted/Rejected/Hired/etc)
    │                          │
    │                          ├──→ notifications/email_service.py
    │                          │    send_application_status_changed_email()
    │                          │
    │                          └──→ smtp.gmail.com:587
    │                               Send with Status Message
    │
    └────────────────────────────────────────────────→ Candidate Inbox


3. INTERVIEW SCHEDULING EMAIL (DUAL)
──────────────────────────────────────
  Recruiter              Django Backend              Gmail SMTP
  ─────────────────────────────────────────────────────────────────
    │
    ├──→ Schedule Interview
    │     (POST /api/interviews/schedule)
    │                          │
    │                          ├──→ interviews/services.py
    │                          │    schedule_interview()
    │                          │
    │                          ├──→ notifications/email_service.py
    │                          │    send_interview_scheduled_email()
    │                          │    ┌─→ smtp.gmail.com:587 ─→ Candidate
    │                          │    │
    │                          │    └──→ send_interview_scheduled_to_recruiter()
    │                          │         └─→ smtp.gmail.com:587 ─→ Recruiter
    │
    └────────────────────────────────────────→ Both Receive Details Email


┌─────────────────────────────────────────────────────────────────────┐
│                    CONFIGURATION FLOW                               │
└─────────────────────────────────────────────────────────────────────┘

.env (System Environment)
  ├── EMAIL_HOST_USER = seoulhossain27@gmail.com
  ├── EMAIL_HOST_PASSWORD = yvaf vyaj pbtx jpal
  └── DEFAULT_FROM_EMAIL = seoulhossain27@gmail.com
          │
          ↓
config/settings.py
  ├── EMAIL_BACKEND = 'django.core.mail.backends.smtp.EmailBackend'
  ├── EMAIL_HOST = 'smtp.gmail.com'
  ├── EMAIL_PORT = 587
  ├── EMAIL_USE_TLS = True
  └── Email credentials from environment variables
          │
          ↓
notifications/email_service.py
  ├── send_application_submitted_email()
  ├── send_application_status_changed_email()
  ├── send_interview_scheduled_email()
  └── send_interview_scheduled_to_recruiter()
          │
          ↓
Gmail SMTP Server (smtp.gmail.com:587)
  └── Delivers emails to recipients
```

---

## Role-Based Access Control Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                    ROLE HIERARCHY & PERMISSIONS                     │
└─────────────────────────────────────────────────────────────────────┘

ADMIN (👨‍💼)
├─ Full System Access
├─ All Tabs: [Pulse, Roles, Flow, Schedule, Signals, Ledger]
├─ Can:
│  ├─ View all jobs
│  ├─ Manage job postings (create, update, close)
│  ├─ View all applications
│  ├─ Change application status
│  ├─ Schedule/reschedule interviews
│  ├─ View interview feedback
│  ├─ Access audit logs
│  └─ Manage notifications
└─ Database: role.code = 'admin'


HIRING MANAGER (📋)
├─ Extended Access
├─ All Tabs: [Pulse, Roles, Flow, Schedule, Signals, Ledger]
├─ Can:
│  ├─ View open jobs only
│  ├─ View all applications
│  ├─ Change application status
│  ├─ Schedule/reschedule interviews
│  ├─ View and add interview feedback
│  ├─ Access audit logs
│  └─ Manage notifications
└─ Database: role.code = 'hiring_manager'


RECRUITER (🎯)
├─ Medium Access
├─ Tabs: [Pulse, Roles, Flow, Schedule, Signals]
├─ Can:
│  ├─ View open jobs only
│  ├─ View applications
│  ├─ Change application status
│  ├─ Schedule/reschedule interviews
│  ├─ Manage notifications
│  └─ Cannot: Access audit logs
└─ Database: role.code = 'recruiter'


CANDIDATE (👤)
├─ Limited Access
├─ Tabs: [Pulse, Roles, Flow, Signals]
├─ Can:
│  ├─ View open jobs only
│  ├─ Submit applications
│  ├─ View own applications
│  ├─ Check application status
│  ├─ Manage notifications
│  └─ Cannot: Schedule interviews, access audit
└─ Database: role.code = 'candidate'


┌─────────────────────────────────────────────────────────────────────┐
│                 LOGIN FLOW WITH ROLE SELECTION                      │
└─────────────────────────────────────────────────────────────────────┘

1. User visits App
   ├─→ AuthScreen Component Displayed
   │   └─→ Beautiful Role Dropdown Shown
   │
   ├─ "Select Role" Dropdown:
   │  ├─ 👨‍💼 Administrator
   │  ├─ 🎯 Recruiter
   │  ├─ 📋 Hiring Manager
   │  └─ 👤 Candidate

2. User Selects Role
   ├─→ Choose Login or Sign Up
   │   ├─ LOGIN Tab
   │   │  └─ Validate existing credentials
   │   │
   │   └─ SIGN UP Tab
   │      └─ Create new account with selected role

3. Form Submission
   ├─ Admin:
   │  └─ Requires: Username, Password, Security Key
   │
   └─ Other Roles:
      ├─ Login: Username/Email + Password
      └─ SignUp: Name + Username + Email + Password

4. Authentication
   ├─→ Validate credentials
   ├─→ Save session with role
   └─→ Redirect to dashboard

5. Dashboard Access
   ├─ Tabs shown based on role
   ├─ API requests include 'X-ATS-Role' header
   └─ Backend validates permissions


┌─────────────────────────────────────────────────────────────────────┐
│              EMAIL NOTIFICATION DECISION TREE                        │
└─────────────────────────────────────────────────────────────────────┘

Application Event Occurs
  │
  ├─→ Application Submitted?
  │   ├─ Yes → send_application_submitted_email(candidate)
  │   │        ├─ Subject: "Application Submitted - [Job Title]"
  │   │        ├─ To: candidate.email
  │   │        └─ Content: Confirmation + Application ID
  │   │
  │   └─ Status Changed?
  │       ├─ Yes → send_application_status_changed_email()
  │       │        ├─ Check new status
  │       │        ├─ Shortlisted → "Congratulations message"
  │       │        ├─ Rejected → "Rejection message"
  │       │        ├─ Hired → "Offer message"
  │       │        └─ Other → "Generic update message"
  │       │
  │       └─ Interview Scheduled?
  │           ├─ Yes → send_interview_scheduled_email()
  │           │        ├─ To: candidate.email
  │           │        ├─ Subject: "Interview Scheduled - [Job]"
  │           │        ├─ Content: Date, Time, Duration, Interviewer
  │           │        │
  │           │        └─ send_interview_scheduled_to_recruiter()
  │           │             ├─ To: recruiter.email
  │           │             ├─ Subject: "Interview Scheduled - [Candidate]"
  │           │             └─ Content: Candidate info + Interview details
  │           │
  │           └─ No further action
  │
  └─ Check if all criteria met → Send Email


┌─────────────────────────────────────────────────────────────────────┐
│                    FRONTEND STATE MANAGEMENT                         │
└─────────────────────────────────────────────────────────────────────┘

Browser Storage (localStorage)
├─ SESSION_STORAGE_KEY: ats_session
│  └─ Stores: { role, name, identifier, email }
│
└─ CANDIDATE_STORAGE_KEY: ats_candidate_accounts
   └─ Stores: [ { name, identifier, email, password, role }, ... ]

React State (App Component)
├─ session: Current logged-in user
├─ activeTab: Currently visible tab
├─ selectedRole: Selected role in auth dropdown
└─ All data: jobs, applications, interviews, notifications, etc.

Role Constants
├─ ROLES.ADMIN = 'admin'
├─ ROLES.RECRUITER = 'recruiter'
├─ ROLES.HIRING_MANAGER = 'hiring_manager'
└─ ROLES.CANDIDATE = 'candidate'

Tab Visibility Logic
├─ isAdmin → Show all tabs
├─ isHiringManager → Show [Pulse, Roles, Flow, Schedule, Signals, Ledger]
├─ isRecruiter → Show [Pulse, Roles, Flow, Schedule, Signals]
└─ isCandidate → Show [Pulse, Roles, Flow, Signals]
```

---

## Data Flow Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                    END-TO-END DATA FLOW                             │
└─────────────────────────────────────────────────────────────────────┘

FRONTEND                    API                        BACKEND
─────────────────────────────────────────────────────────────────

Candidate Profile
  │
  ├──→ POST /api/applications/
  │    (Submit Application)
  │                          │
  │                          ├──→ applications/views.py
  │                          │    apply_for_job()
  │                          │
  │                          ├──→ applications/services.py
  │                          │    ├─ submit_application()
  │                          │    └─ send_application_submitted_email()
  │                          │
  │                          ├──→ Database
  │                          │    ├─ Create Application
  │                          │    ├─ Create Resume
  │                          │    └─ Log Audit Entry
  │                          │
  │                          ├──→ Gmail SMTP
  │                          │    └─ Send Confirmation Email
  │                          │
  │                          └──→ Response: { id, status }
  │
  ├────────────────────────────────────────→ UI Updated
  │
  └─────────────────────────→ Email Sent to seoulhossain27@gmail.com


Recruiter Dashboard
  │
  ├──→ GET /api/applications/?status=submitted
  │    (Get Applications)
  │                          │
  │                          └──→ Return filtered applications
  │
  ├──→ PATCH /api/applications/{id}/status
  │    (Update Status)
  │                          │
  │                          ├──→ applications/views.py
  │                          │    application_update_status()
  │                          │
  │                          ├──→ applications/services.py
  │                          │    ├─ update_application_status()
  │                          │    └─ send_application_status_changed_email()
  │                          │
  │                          ├──→ Gmail SMTP
  │                          │    └─ Send Status Email to Candidate
  │                          │
  │                          └──→ Response: Updated Application
  │
  └────────────────────────────────────────→ UI Updated + Email Sent
```

---

## Technology Stack Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                    TECHNOLOGY STACK                                 │
└─────────────────────────────────────────────────────────────────────┘

FRONTEND LAYER
├─ React 19.2.6
├─ Vite 8.0.12 (Build Tool)
├─ Tailwind CSS 3.4.17 (Styling)
├─ ESLint (Code Quality)
└─ localStorage (Session Management)

API LAYER
├─ Django 6.0.5
├─ Django ORM
├─ Custom Middleware (CORS, CSRF)
└─ JSON Request/Response Format

EMAIL LAYER
├─ Django Email Backend (SMTP)
├─ Gmail SMTP Server
│  ├─ Host: smtp.gmail.com
│  ├─ Port: 587
│  └─ TLS: Enabled
└─ HTML Email Templates

DATABASE LAYER
├─ PostgreSQL (Supabase)
├─ Django Migrations
└─ Role-based Access Control

ASYNC LAYER
├─ Celery (Task Queue) [Optional]
├─ Redis (Message Broker)
└─ Background Email Sending [Future]

MONITORING
├─ Django Logging
├─ Audit Logs in Database
└─ Error Tracking
```

This architecture ensures:
✅ Clean separation of concerns
✅ Scalable email delivery
✅ Role-based access control
✅ Secure credential management
✅ Comprehensive audit trail
