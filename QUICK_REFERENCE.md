# 🚀 Quick Reference & Troubleshooting Guide

## 📋 Quick Checklist Before Running

### Backend Setup Checklist
- [ ] Python 3.9+ installed
- [ ] PostgreSQL installed and running
- [ ] Redis installed (for Celery)
- [ ] Create `.env` file with credentials
- [ ] Run `pip install -r requirements.txt`
- [ ] Run `python manage.py migrate`
- [ ] Start server with `python manage.py runserver`

### Frontend Setup Checklist
- [ ] Node.js 18+ installed
- [ ] npm installed
- [ ] Navigate to `frontend/` directory
- [ ] Create `.env.local` with API_BASE
- [ ] Run `npm install`
- [ ] Start with `npm run dev`

### Email Configuration Checklist
- [ ] Gmail account: tk839587@gmail.com
- [ ] App password: kxfo cyzy ijtb wysx
- [ ] `.env` has EMAIL_HOST_USER
- [ ] `.env` has EMAIL_HOST_PASSWORD
- [ ] `.env` has DEFAULT_FROM_EMAIL
- [ ] Django EMAIL_BACKEND is set to SMTP

---

## 🎮 Testing Commands

### Backend Testing
```bash
# Test email configuration
python manage.py shell
>>> from django.core.mail import send_mail
>>> send_mail('Test', 'Test message', 'tk839587@gmail.com', ['tk839587@gmail.com'])

# Run migrations
python manage.py migrate

# Create superuser
python manage.py createsuperuser

# Run tests
python manage.py test

# Start server
python manage.py runserver 0.0.0.0:8000
```

### Frontend Testing
```bash
# Start development server
npm run dev

# Run linting
npm run lint

# Build for production
npm run build

# Preview production build
npm run preview
```

---

## 🔍 Debugging Guide

### Issue: "Module not found" errors

**Backend:**
```bash
# Make sure you're in the ats directory
cd ats

# Check Python path
echo $PYTHONPATH

# Reinstall dependencies
pip install -r requirements.txt

# Try running with explicit path
PYTHONPATH=. python manage.py runserver
```

**Frontend:**
```bash
# Clear node modules and reinstall
rm -rf node_modules
rm package-lock.json
npm install

# Check for syntax errors
npm run lint

# Run with debug logging
DEBUG=* npm run dev
```

### Issue: Email not sending

**Checklist:**
```
1. Is Django email backend set to SMTP?
   - Check: config/settings.py line ~180
   - Should be: EMAIL_BACKEND = 'django.core.mail.backends.smtp.EmailBackend'

2. Are environment variables set?
   - EMAIL_HOST_USER=tk839587@gmail.com
   - EMAIL_HOST_PASSWORD=kxfo cyzy ijtb wysx
   - DEFAULT_FROM_EMAIL=tk839587@gmail.com

3. Can you reach smtp.gmail.com:587?
   - telnet smtp.gmail.com 587
   - Should connect successfully

4. Is the Gmail account using App Passwords?
   - Regular passwords won't work
   - Must use 16-character app password

5. Check Django logs
   - Look for email-related error messages
   - Check firewall/antivirus blocking SMTP
```

**Debug Test:**
```python
# In Django shell
from django.core.mail import send_mail
from django.conf import settings

print("Email backend:", settings.EMAIL_BACKEND)
print("Email host:", settings.EMAIL_HOST)
print("Email port:", settings.EMAIL_PORT)
print("Email user:", settings.EMAIL_HOST_USER)

# Try sending
result = send_mail(
    'Test Subject',
    'Test Body',
    settings.DEFAULT_FROM_EMAIL,
    ['tk839587@gmail.com'],
    fail_silently=False,
)
print("Email sent successfully:", result == 1)
```

### Issue: Login not working

**Check:**
```javascript
// In browser console
localStorage.getItem('ats_session')
// Should show: {"role":"admin","name":"Admin","identifier":"test"}

localStorage.getItem('ats_candidate_accounts')
// Should show array of saved accounts

// Try admin login
// Username: test
// Password: test
// Security Key: 20
```

### Issue: Role dropdown not showing

**Check:**
```javascript
// Verify role constants are defined
console.log(ROLES)
console.log(ROLE_LABELS)

// Check AuthScreen component is rendering
// Should see role dropdown above login form

// Inspect element
// <select> element should have all role options
```

### Issue: Tab visibility wrong

**Check:**
```javascript
// In React DevTools
console.log('Session:', session)
console.log('Is Admin:', isAdmin)
console.log('Visible Tabs:', visibleTabs)

// Verify tab IDs match
// candidateTabIds should include correct tab IDs
// recruiterTabIds should be correctly defined
```

---

## 🗂️ File Structure Reference

```
ats/
├── config/
│   ├── settings.py ........... ✅ Email config added
│   ├── urls.py
│   ├── middleware.py
│   └── asgi.py / wsgi.py
├── accounts/
│   ├── models.py ............ User, Role models
│   ├── constants.py ......... Role constants
│   ├── views.py
│   └── signals.py .......... Auto-create roles
├── applications/
│   ├── models.py ............ Application, Resume
│   ├── services.py ......... ✅ Email calls added
│   ├── views.py
│   └── keywords.py
├── interviews/
│   ├── models.py ............ Interview, Feedback
│   ├── services.py ......... ✅ Email calls added
│   └── views.py
├── notifications/
│   ├── models.py ............ Notification
│   ├── email_service.py .... ✅ NEW! Email functions
│   ├── tasks.py ............ Celery tasks
│   └── views.py
├── jobs/
│   ├── models.py ............ Job
│   ├── views.py
│   └── tasks.py
└── audit/
    ├── models.py ............ AuditLog
    └── views.py

frontend/
├── src/
│   ├── App.jsx ............. ✅ Role system updated
│   ├── main.jsx
│   ├── App.css
│   └── index.css
├── .env.example ............ ✅ Updated
├── package.json
├── vite.config.js
├── tailwind.config.js
└── eslint.config.js

├── .env.example ............ ✅ Environment template
├── CHANGES_SUMMARY.md ...... ✅ NEW! This file
├── IMPLEMENTATION_UPDATES.md ✅ NEW! Detailed guide
└── ARCHITECTURE.md ........ ✅ NEW! System architecture
```

---

## 📚 API Endpoints Reference

### Authentication (Frontend localStorage)
```
No dedicated endpoints - uses browser storage
Session key: ats_session
```

### Accounts
```
GET /api/accounts/users/
  Headers: 
    - X-ATS-Role: [admin|recruiter|hiring_manager|candidate]
  Response: { count, page, page_size, results: [{ id, username, email, name, is_staff }] }
```

### Jobs
```
GET /api/jobs/?status=open&q=python&page=1&page_size=10
POST /api/jobs/
GET /api/jobs/{id}/
```

### Applications
```
GET /api/applications/?status=submitted&job_id=1&candidate_id=5&page=1
GET /api/applications/{id}/
POST /api/applications/ ✅ Sends email
PATCH /api/applications/{id}/status ✅ Sends email
```

### Interviews
```
POST /api/interviews/schedule ✅ Sends emails (both recipient types)
GET /api/interviews/?status=scheduled&application_id=1&page=1
POST /api/interviews/{id}/reschedule
POST /api/interviews/{id}/cancel
POST /api/interviews/{id}/complete
```

### Notifications
```
GET /api/notifications/?page=1&page_size=10
POST /api/notifications/mark-read
```

### CSRF
```
GET /api/csrf/
Response: { csrfToken: "..." }
```

---

## 🔐 Security Reminders

```
❌ DO NOT:
   - Commit .env files to git
   - Use plain text passwords
   - Share app passwords in messages
   - Use same password for multiple services
   - Deploy with DEBUG=true

✅ DO:
   - Use environment variables
   - Rotate credentials periodically
   - Use App Passwords for Gmail (not regular password)
   - Keep .env in .gitignore
   - Review email logs regularly
   - Use HTTPS in production
   - Validate all user inputs
```

---

## 📊 Email Sending Status Codes

### Success
```
Code 1: Email sent successfully
        All recipients received the message
        No exceptions raised
```

### Failures
```
Code 0: Email failed to send
        Check SMTP connection
        Check credentials
        
Code -1: Silent failure
        fail_silently=True is set
        Check Django logs
        
Code None: No recipients
        Check recipient email address
        Verify email is not null
```

---

## 🎯 Role Permission Summary

| Feature | Admin | Hiring Manager | Recruiter | Candidate |
|---------|-------|----------------|-----------|-----------|
| View All Jobs | ✅ | ✅ | ✅ | ✅ |
| Create Job | ✅ | ❌ | ❌ | ❌ |
| View All Applications | ✅ | ✅ | ✅ | ❌ (Own only) |
| Change Status | ✅ | ✅ | ✅ | ❌ |
| Schedule Interview | ✅ | ✅ | ✅ | ❌ |
| Add Feedback | ✅ | ✅ | ❌ | ❌ |
| View Audit Log | ✅ | ✅ | ❌ | ❌ |
| Apply for Job | ❌ | ❌ | ❌ | ✅ |
| View Notifications | ✅ | ✅ | ✅ | ✅ |
| Receive Emails | ✅ | ✅ | ✅ | ✅ |

---

## 🔄 Workflow Examples

### Example 1: Candidate Applies to Job
```
1. Candidate logs in (role: candidate)
2. Navigates to "Roles" tab (Jobs list)
3. Clicks "Apply" on job
4. Selects resume
5. Clicks submit
↓
System:
- Creates Application record
- Saves Resume
- Logs audit entry
- Sends confirmation email to candidate
- Updates UI with success message
↓
Candidate receives email:
- Subject: "Application Submitted - [Job Title]"
- Content: Confirmation + Application ID
```

### Example 2: Recruiter Changes Application Status
```
1. Recruiter logs in (role: recruiter)
2. Goes to "Flow" tab (Applications)
3. Finds application
4. Changes status to "Shortlisted"
5. Clicks save
↓
System:
- Updates Application status
- Logs audit entry
- Generates status change email
- Sends to candidate
- Updates UI
↓
Candidate receives email:
- Subject: "Application Status Updated - [Job Title]"
- Content: "Congratulations! You have been shortlisted."
```

### Example 3: Hiring Manager Schedules Interview
```
1. Hiring Manager logs in (role: hiring_manager)
2. Goes to "Schedule" tab (Interviews)
3. Creates new interview
4. Selects candidate, interviewer, date/time
5. Clicks schedule
↓
System:
- Checks availability (no conflicts)
- Creates Interview record
- Updates Application status to "Interviewing"
- Sends email to candidate with details
- Sends email to recruiter with confirmation
- Logs audit entry
↓
Both receive emails with interview details
```

---

## 🆘 Emergency Fixes

### Clear Browser Cache
```javascript
// In browser console
localStorage.clear()
location.reload()
```

### Reset Database
```bash
# WARNING: This deletes all data!
python manage.py migrate accounts zero
python manage.py migrate
```

### Force Reinstall
```bash
# Backend
rm -rf venv
python -m venv venv
source venv/bin/activate  # or venv\Scripts\activate on Windows
pip install -r requirements.txt
python manage.py migrate

# Frontend
cd frontend
rm -rf node_modules
npm install
npm run dev
```

---

## 📞 Support Resources

**Documentation Files:**
- `CHANGES_SUMMARY.md` - Overview of all changes
- `IMPLEMENTATION_UPDATES.md` - Detailed implementation guide
- `ARCHITECTURE.md` - System architecture & diagrams
- `.env.example` - Environment variables template

**Key Contacts:**
- Email System: tk839587@gmail.com (Gmail account)
- Gmail Settings: https://myaccount.google.com/apppasswords

**Useful Links:**
- Django Email: https://docs.djangoproject.com/en/6.0/topics/email/
- Gmail SMTP: https://support.google.com/accounts/answer/185833
- React Documentation: https://react.dev
- Tailwind CSS: https://tailwindcss.com

---

## ✅ Final Verification Checklist

Before going to production:
- [ ] All environment variables set
- [ ] Email sending tested successfully
- [ ] User authentication working for all roles
- [ ] Tab visibility correct for each role
- [ ] Applications and interviews trigger emails
- [ ] Database migrations applied
- [ ] No console errors in frontend
- [ ] API requests return correct data
- [ ] Audit logs being recorded
- [ ] Security key working for admin login
- [ ] New candidate accounts can be created
- [ ] Credentials stored securely

---

**Everything is ready! Happy coding! 🎉**
