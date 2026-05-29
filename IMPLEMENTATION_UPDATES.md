# ATS System - Updated Implementation Guide

## Recent Updates

### 1. **Role System Enhancement**
Added comprehensive role-based access control with the following roles:
- **Admin** (👨‍💼): Full system access, manage all operations
- **Recruiter** (🎯): Can view jobs, applications, schedule interviews, access notifications
- **Hiring Manager** (📋): Can view jobs, applications, schedule interviews, manage feedback, access audit logs, notifications
- **Candidate** (👤): Can view open jobs, submit applications, track application status, access notifications

### 2. **Terminology Updates**
- ✅ "Employee" renamed to "Candidate" throughout the system
- ✅ Updated storage keys and variable names for consistency
- ✅ Updated UI labels and descriptions

### 3. **Authentication UI Redesign**
- ✅ Replaced separate "Admin/Employee" buttons with beautiful role dropdown selector
- ✅ Single login/signup form for all roles
- ✅ Role-specific form fields and validation
- ✅ Improved UX with emoji indicators for each role

### 4. **Email System Implementation**
Integrated Gmail SMTP for automated email notifications:

#### Emails Sent:
1. **Application Submitted** - Candidate receives confirmation
2. **Application Status Changed** - Candidate notified when status changes:
   - Shortlisted
   - Interviewing
   - Reviewed
   - Rejected
   - Hired
   - Withdrawn
3. **Interview Scheduled** - Candidate and Recruiter both receive notifications

#### Configuration:
- Email Backend: Gmail SMTP (port 587, TLS)
- Sender: seoulhossain27@gmail.com
- App Password: yvaf vyaj pbtx jpal (stored in environment variables)

## Backend Setup

### 1. Update Environment Variables
Create or update `.env` file with:

```
EMAIL_HOST_USER=tk839587@gmail.com
EMAIL_HOST_PASSWORD=kxfo cyzy ijtb wysx
DEFAULT_FROM_EMAIL=tk839587@gmail.com
```

### 2. Email Service Module
New file created: `ats/notifications/email_service.py`
- `send_application_submitted_email(application)`
- `send_application_status_changed_email(application, old_status, new_status)`
- `send_interview_scheduled_email(interview)`
- `send_interview_scheduled_to_recruiter(interview)`

### 3. Integration Points
Email functions are automatically called from:
- `applications/services.py` → `submit_application()`
- `applications/services.py` → `update_application_status()`
- `interviews/services.py` → `schedule_interview()`

### 4. Settings Update
Modified `config/settings.py`:
```python
EMAIL_BACKEND = 'django.core.mail.backends.smtp.EmailBackend'
EMAIL_HOST = 'smtp.gmail.com'
EMAIL_PORT = 587
EMAIL_USE_TLS = True
EMAIL_HOST_USER = os.getenv('EMAIL_HOST_USER')
EMAIL_HOST_PASSWORD = os.getenv('EMAIL_HOST_PASSWORD')
DEFAULT_FROM_EMAIL = os.getenv('DEFAULT_FROM_EMAIL')
```

## Frontend Updates

### 1. Role Constants
Added role management system:
```javascript
ROLES = {
  ADMIN: 'admin',
  RECRUITER: 'recruiter',
  HIRING_MANAGER: 'hiring_manager',
  CANDIDATE: 'candidate',
}

ROLE_LABELS = {
  admin: '👨‍💼 Administrator',
  recruiter: '🎯 Recruiter',
  hiring_manager: '📋 Hiring Manager',
  candidate: '👤 Candidate',
}
```

### 2. Storage Keys Updated
- `CANDIDATE_STORAGE_KEY` (was: EMPLOYEE_STORAGE_KEY)
- `DEFAULT_CANDIDATES` (was: DEFAULT_EMPLOYEES)
- Functions: `readCandidateAccounts()`, `saveCandidateAccount()`

### 3. Tab Visibility Rules
- **Admin**: Access to all tabs (Pulse, Roles, Flow, Schedule, Signals, Ledger)
- **Hiring Manager**: Pulse, Roles, Flow, Schedule, Signals, Ledger
- **Recruiter**: Pulse, Roles, Flow, Schedule, Signals
- **Candidate**: Pulse, Roles, Flow, Signals

### 4. Login/Signup UI
Beautiful role dropdown selector with:
- Tab-based mode switching (Login/Signup)
- Single role dropdown for all roles
- Role-specific form fields
- Role-specific button labels

## Test Credentials

### Admin
- Username: `test`
- Password: `test`
- Security Key: `20`
- Access: Full system access

### Default Candidate Account
- Username: `candidate`
- Password: `candidate`
- Email: `candidate@example.com`
- Role: Candidate
- Access: View jobs, apply, track applications

### Create New Accounts
Use the Sign Up tab with role dropdown to create:
- Recruiter accounts
- Hiring Manager accounts
- Candidate accounts

## Email Testing

### Testing Gmail Integration:
1. Ensure environment variables are set correctly
2. Test via application submission:
   - Login as candidate
   - Apply to a job
   - Check email inbox (tk839587@gmail.com receives confirmation)

3. Test status changes:
   - Login as recruiter/hiring manager
   - Update application status
   - Email sent to candidate with status update

4. Test interview scheduling:
   - Schedule an interview
   - Candidate receives interview details
   - Recruiter receives confirmation

## Database Considerations

The system automatically creates roles on migration:
- Admin
- Recruiter
- Hiring Manager
- Candidate

Roles are assigned via the `Role` model in `accounts/models.py` and enforced through signals.

## API Integration

All API endpoints remain the same. Email sending is transparent:
- POST `/api/applications/` → Application submitted email
- PATCH `/api/applications/{id}/status` → Status change email
- POST `/api/interviews/schedule` → Interview scheduled emails

## Frontend Environment

Add `.env.local` (or `.env` for development):
```
VITE_API_BASE=http://localhost:8000/api
```

## Running the System

### Backend
```bash
# Set up environment
set DJANGO_DEBUG=true
set EMAIL_HOST_USER=tk839587@gmail.com
set EMAIL_HOST_PASSWORD=kxfo cyzy ijtb wysx

# Run migrations
python manage.py migrate

# Start server
python manage.py runserver
```

### Frontend
```bash
# Install dependencies
npm install

# Set up environment
echo "VITE_API_BASE=http://localhost:8000/api" > .env.local

# Start development server
npm run dev
```

## Security Notes

⚠️ **Important**: 
- Never commit `.env` files with real credentials
- Use environment variables in production
- Gmail app passwords are different from regular passwords
- Store credentials securely in production environments

## Feature Checklist

- ✅ Roles: Admin, Recruiter, Hiring Manager, Candidate
- ✅ Role-based UI access control
- ✅ Beautiful role dropdown in login
- ✅ Email on application submission
- ✅ Email on application status change
- ✅ Email on interview scheduling
- ✅ Terminology: Employee → Candidate
- ✅ Gmail SMTP configuration
- ✅ Consistent role constants throughout
