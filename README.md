# Recruitment-Applicant-Tracking-System (ATS)

## Overview

The Applicant Tracking System (ATS) is a web-based recruitment management platform designed to streamline the hiring process. The system enables organizations to manage job postings, candidate applications, interview scheduling, notifications, and recruitment workflows through a role-based access control mechanism.

## Project Purpose
This project was developed as part of the ICT712 Enterprise Systems Development assessment to demonstrate modern full-stack software engineering practices, including authentication, role-based access control, REST APIs, database design, and workflow automation.

## Key Features

* Role-Based Access Control (Admin, Recruiter, Hiring Manager, Candidate)
* User Authentication and Authorization
* Job Posting and Management
* Candidate Application Tracking
* Interview Scheduling and Management
* Automated Email Notifications
* Audit Log Monitoring
* Dashboard Analytics and Workflow Management

## Technology Stack

### Frontend

* React.js
* Tailwind CSS
* Vite

### Backend

* Django
* Django REST Framework
* PostgreSQL

### Additional Services

* Gmail SMTP Email Integration
* Celery & Redis (Background Tasks)

## User Roles

### Administrator

* Manage users and system settings
* View audit logs
* Full system access

### Recruiter

* Manage job applications
* Schedule interviews
* Track recruitment progress

### Hiring Manager

* Review candidates
* Manage interview processes
* Provide hiring decisions

### Candidate

* Browse job opportunities
* Submit applications
* Track application status

## System Modules

* Authentication & User Management
* Job Management
* Application Management
* Interview Scheduling
* Notification Service
* Audit Logging

## Installation
git clone <repository-url> 
cd ats 

# Backend 
pip install -r requirements.txt 
python manage.py migrate 
python manage.py runserver 

# Frontend cd frontend 
npm install 
npm run dev

## Recommendations and Future Enhancements

* Resume Parsing with AI
* Candidate Ranking System
* Advanced Analytics Dashboard
* Real-Time Notifications
* Video Interview Integration

## Authors

## Designed and Developed by Group 12
## ICT712 Enterprise Systems Development Project.
