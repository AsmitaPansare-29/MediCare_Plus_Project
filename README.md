# MediCare+ — Healthcare Management System

MediCare+ is an academic full-stack healthcare-management prototype built with Node.js, Express, MySQL, HTML, CSS and JavaScript. It includes patient, doctor and administrator workspaces, appointment management, prescriptions, lab reports and rule-based health recommendations.

> **Important:** Not ready for clinical use or real patient data. It has password sign-in and server-side role checks, but no audit trail, MFA or compliance review.

## Features
- Patient workspace for personal profile, appointments, prescriptions, reports and recommendations.
- Doctor workspace for viewing appointments assigned to the selected doctor and updating appointment status/consultation notes.
- Admin workspace for managing the existing patient, doctor and healthcare records.
- Appointment conflict check: a non-cancelled appointment cannot be created or moved onto an already occupied doctor/date/time slot.
- Parameterized SQL queries for the main data operations.

## Requirements
- Node.js LTS (18 or newer recommended)
- MySQL 8.x

## Setup
1. Extract the ZIP and open a terminal in the `MediCare_Plus` folder.
2. Create a MySQL database and import `database_setup.sql` using MySQL Workbench. **This script drops and recreates the project tables; it deletes existing data in those tables. Back up your database first.**
3. Copy `.env.example` to `.env` and set your local MySQL credentials. Never commit `.env`.
4. Run `npm install`.
5. Run `npm start`.
6. Open `http://localhost:3000`.

## Sign-in
There are no default accounts. After importing the database, create them (password of 12+ characters):

    USER_PASSWORD='...' node scripts/create-user.js admin you@example.com
    USER_PASSWORD='...' node scripts/create-user.js doctor doc@example.com D101
    USER_PASSWORD='...' node scripts/create-user.js patient aditi@gmail.com P101

An existing database only needs this script; do not re-import the SQL file. Set `NODE_ENV=production` behind HTTPS. The SQL Explorer is off unless `ENABLE_SQL_EXPLORER=true`. Sessions are held in memory, so a restart signs everyone out.

## Database and sample data
The schema and sample data are in `database_setup.sql`. Sample appointments are dated in the sample dataset and may be historical depending on when you run the project.

## Known production gaps
- Add password reset, MFA, account management, persistent sessions and audit logging.
- Add verified doctor onboarding, credentials/licence verification and account approval.
- Add structured recurring doctor schedules, leave/holiday management, slot duration and timezone handling.
- Add transactional booking, concurrency-safe slot reservation, rescheduling/cancellation policies and notifications. The current conflict check is an application-level safeguard and should be strengthened with transactions/locking before multi-user production use.
- Add a proper clinical encounter model, immutable prescription versions, allergy/interaction checks by qualified clinical systems, signed notes, audit trails and patient consent. The app does not provide clinical decision-making and recommendations are informational rules only.
- Add automated integration tests, rate limiting, CSRF/session protections, secure headers, input validation, monitoring, backups and disaster recovery.

## Project structure
- `server.js` — Express API routes
- `db.js` — MySQL connection
- `database_setup.sql` — schema and demo data
- `public/` — browser UI, pages, styles and shared JavaScript
