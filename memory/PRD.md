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

## What's Been Implemented

### Feb 2, 2026 - Latest Updates
- ✅ **Workplace Join Code System**
  - Workplaces now generate a 6-character alphanumeric join code (e.g., "ABC123")
  - Supervisors can view, copy, and regenerate join codes
  - Workers join workplaces by entering the code
  - Workers can only submit Take 5s to workplaces they've joined
  - Workers can leave workplaces they've joined
  - Proper validation: duplicate joins rejected, invalid codes rejected

- ✅ **Employee Profile View**
  - Supervisors can click on any employee in their dashboard
  - View detailed stats: today/week/month/year/all-time Take 5 counts
  - View risk distribution per employee
  - "Full Profile" button navigates to dedicated employee page
  - Full Take 5 history for each employee

- ✅ **Australian Mining Risk Matrix (5×5)**
  - Accessible via "View Risk Matrix" button on Step 3 (ASSESS) of Take 5 form
  - Shows LIKELIHOOD × CONSEQUENCE matrix
  - Color-coded: Low (green), Medium (amber), High (red), Extreme (purple)
  - Includes action descriptions for each risk level

- ✅ **Dashboard Stats Bug Fix**
  - Dashboard now shows user-specific counts only
  - New users start with 0 for all counters
  - Stats: my_take5s, my_today, my_week, workplace_count

### Previous Implementation
- ✅ JWT-based authentication with self-registration
- ✅ Worker and Supervisor role system
- ✅ Profile photos for employees
- ✅ SLAM methodology 4-step Take 5 form
- ✅ PPE checklist (10 items), Weather conditions (7 options)
- ✅ Hazard templates by industry with custom entry option
- ✅ Digital signature canvas
- ✅ Photo upload for work area
- ✅ Email notifications via Resend API
- ✅ Supervisor dashboard with live activity feed
- ✅ Shift breakdown (Day/Afternoon/Night)
- ✅ Risk distribution analytics

## Test Results (Feb 2, 2026)
- Backend: **100% pass rate** (22/22 tests)
- Frontend: **100% pass rate**
- All new features verified working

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
│       ├── components/
│       │   └── RiskMatrixModal.js (5x5 Risk Matrix)
│       ├── contexts/AuthContext.js
│       └── pages/
│           ├── LoginPage.js
│           ├── RegisterPage.js
│           ├── DashboardPage.js (user-specific stats)
│           ├── NewTake5Page.js (4-step SLAM wizard + Risk Matrix)
│           ├── Take5DetailPage.js
│           ├── WorkplacesPage.js (Join codes, Join workplace)
│           ├── SupervisorDashboard.js (My Sites, Employee view)
│           ├── EmployeeProfilePage.js (Individual employee stats)
│           └── ProfilePage.js
└── memory/
    └── PRD.md
```

## Key API Endpoints

### Workplace Join Code System
- `POST /api/workplaces` - Create workplace (generates join_code)
- `POST /api/workplaces/join` - Join workplace with code
- `POST /api/workplaces/{id}/regenerate-code` - Regenerate join code
- `POST /api/workplaces/{id}/leave` - Leave workplace
- `GET /api/workplaces/my` - Get user's joined workplaces

### Employee Management
- `GET /api/supervisor/employee/{id}/stats` - Get employee stats
- `GET /api/supervisor/employees` - List all employees under supervisor
- `GET /api/workplaces/{id}/members` - Get workplace members

### Configuration
- `GET /api/config/risk-matrix` - Australian 5x5 Risk Matrix

## Database Schema
- **users**: `{ user_id, email, password_hash, full_name, role, profile_photo, assigned_workplaces: [workplace_id] }`
- **workplaces**: `{ workplace_id, name, location, industry_type, supervisor_emails, join_code, member_count }`
- **take5s**: `{ take5_id, worker_id, workplace_id, hazards, ppe_worn, weather_conditions, shift, signature_data, ... }`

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
