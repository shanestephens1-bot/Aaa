# Digital Take 5 Safety App - PRD

## Original Problem Statement
Build an app that will replace physical Take 5s from mine sites and makes it digital, saving each Take 5 and automatically emails them to a group email for the supervisors.

## User Personas
1. **Workers** - Mining/industrial workers who complete Take 5 safety assessments before starting work
2. **Supervisors** - Safety managers who monitor employee compliance and review Take 5 submissions

## Core Requirements (Static)
- Digital Take 5 form with standard fields (task, location, hazards, controls, risk rating)
- Digital signature (e-sign) on each Take 5
- Photo upload for work area documentation
- Automatic email notifications to supervisors
- Customizable workplaces with configurable supervisor emails
- Permanent storage of all Take 5s for legal compliance

## What's Been Implemented (Feb 2, 2026)

### Phase 1 - Core MVP
- ✅ User authentication (JWT-based registration/login)
- ✅ Worker and Supervisor role system
- ✅ Profile photos for employees
- ✅ Workplace management with supervisor email configuration
- ✅ Digital Take 5 form with:
  - Task description
  - Location details
  - Hazard identification with risk levels
  - Control measures
  - Overall risk rating (low/medium/high)
  - Digital signature canvas
  - Work area photo upload
- ✅ Automatic email notifications via Resend API
- ✅ Worker dashboard with personal stats
- ✅ Supervisor dashboard with:
  - Live activity feed
  - Employee list with stats (today/week/month/year)
  - Per-employee Take 5 history
  - Risk distribution metrics
- ✅ All Take 5s permanently stored in MongoDB

### Tech Stack
- **Frontend**: React, Tailwind CSS, Shadcn/UI
- **Backend**: FastAPI, MongoDB
- **Email**: Resend API
- **Auth**: JWT tokens with bcrypt

## Prioritized Backlog

### P0 (Critical)
- All implemented ✅

### P1 (High Priority)
- [ ] PDF export of Take 5 reports
- [ ] Offline support for field use
- [ ] Push notifications for supervisors

### P2 (Medium Priority)
- [ ] Bulk export for compliance audits
- [ ] Custom hazard templates per workplace
- [ ] Shift-based reporting
- [ ] Integration with existing safety systems

### P3 (Nice to Have)
- [ ] Voice-to-text for hazard descriptions
- [ ] QR code check-in at work sites
- [ ] Analytics dashboard with trends

## Next Tasks
1. Add PDF export functionality for Take 5 reports
2. Implement offline mode with service workers
3. Add recurring hazard templates per workplace
4. Build compliance audit export feature
