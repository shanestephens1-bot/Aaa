# Digital Take 5 Safety App - PRD

## Original Problem Statement
Build an app that will replace physical Take 5s from mine sites and makes it digital, saving each Take 5 and automatically emails them to a group email for the supervisors.

## User Personas
1. **Workers** - Mining/industrial workers who complete Take 5 safety assessments before starting work
2. **Supervisors** - Safety managers who monitor employee compliance and review Take 5 submissions

## Core Requirements
- Digital Take 5 form following SLAM methodology (Stop, Look, Assess, Manage)
- Fit for Work declaration
- PPE (Personal Protective Equipment) checklist
- Weather conditions logging
- Shift selection (Morning/Afternoon/Night)
- Hazard identification with pre-defined templates (by industry) and "Other" option
- Digital signature (e-sign) on each Take 5
- Photo upload for work area documentation
- Automatic email notifications to supervisors via Resend
- Customizable workplaces with configurable supervisor emails
- Permanent storage of all Take 5s for legal compliance

## What's Been Implemented (Feb 2, 2026)

### Authentication & Users
- ✅ JWT-based authentication with self-registration
- ✅ Worker and Supervisor role system
- ✅ Profile photos for employees
- ✅ User profile management

### Workplace Management
- ✅ CRUD functionality for workplaces
- ✅ Industry type selection (Mining, Construction, Oil & Gas, General)
- ✅ Customizable supervisor emails per workplace
- ✅ Emergency contact numbers

### Take 5 Form (SLAM Methodology)
- ✅ **Step 1 - STOP**: Workplace selection, shift detection, task description, location, crew name, photo upload
- ✅ **Step 2 - LOOK**: Weather conditions (7 options), PPE checklist (10 items), Fit for Work declaration
- ✅ **Step 3 - ASSESS**: Hazard templates by industry, custom hazard entry, control measures, risk rating
- ✅ **Step 4 - MANAGE**: Summary review, digital signature canvas, submission

### Dashboards
- ✅ Worker dashboard with personal stats and recent Take 5s
- ✅ Supervisor dashboard with:
  - Live activity feed (today's submissions)
  - Employee list with stats (today/week/month/year/all-time)
  - Shift breakdown (Day/Afternoon/Night)
  - Risk distribution overview
  - Per-employee Take 5 history
  - Compliance score

### Backend API
- ✅ All CRUD endpoints for users, workplaces, Take 5s
- ✅ Statistics endpoints (dashboard, shifts, trends, compliance)
- ✅ Supervisor-specific endpoints (employees, live data, employee stats)
- ✅ Configuration endpoints (PPE options, hazard templates, weather options, shifts)

### Email Integration
- ✅ Resend API integration for automatic supervisor notifications
- ✅ Professional HTML email template with full Take 5 details

### Tech Stack
- **Frontend**: React, Tailwind CSS, Shadcn/UI, react-signature-canvas
- **Backend**: FastAPI, MongoDB (motor async driver)
- **Email**: Resend API
- **Auth**: JWT tokens with bcrypt

## Test Results (Feb 2, 2026)
- Backend: **100% pass rate** (38/38 tests)
- Frontend: **95% pass rate**
- All SLAM steps verified working
- Supervisor dashboard verified working

## Prioritized Backlog

### P1 (High Priority)
- [ ] PDF export of Take 5 reports for compliance audits
- [ ] Offline support for field use

### P2 (Medium Priority)
- [ ] Push notifications for supervisors
- [ ] Bulk export for compliance audits
- [ ] Advanced search/filters for Take 5 records

### P3 (Nice to Have)
- [ ] Voice-to-text for hazard descriptions
- [ ] QR code check-in at work sites
- [ ] Emergency contacts section

## Architecture

```
/app/
├── backend/
│   ├── .env (MONGO_URL, DB_NAME, RESEND_API_KEY, JWT_SECRET)
│   ├── requirements.txt
│   └── server.py (FastAPI - all API endpoints)
├── frontend/
│   ├── .env (REACT_APP_BACKEND_URL)
│   ├── package.json
│   └── src/
│       ├── App.js (Routing)
│       ├── contexts/AuthContext.js
│       └── pages/
│           ├── LoginPage.js
│           ├── RegisterPage.js
│           ├── DashboardPage.js
│           ├── NewTake5Page.js (4-step SLAM wizard)
│           ├── Take5DetailPage.js
│           ├── WorkplacesPage.js
│           ├── SupervisorDashboard.js
│           └── ProfilePage.js
└── memory/
    └── PRD.md
```

## Key Database Collections
- **users**: `{ user_id, email, password_hash, full_name, role, profile_photo, ... }`
- **workplaces**: `{ workplace_id, name, location, industry_type, supervisor_emails, ... }`
- **take5s**: `{ take5_id, worker_id, workplace_id, hazards, ppe_worn, weather_conditions, shift, signature_data, ... }`
