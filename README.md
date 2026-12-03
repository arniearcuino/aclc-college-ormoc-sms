# ACLC College Ormoc City — Student Management System (SMS)

A modular, offline-first **Registrar & Student Management System** built with chunked HTML, CSS, and vanilla JavaScript, GSAP motion choreography, Excel round-trip import/export, printable official documents, and environment-driven hooks for **Supabase Email Auth**, **PostgreSQL/MySQL**, **Google Calendar**, and **Gmail Apps Script**.

---

## 1. Quick Start & How to Run

### Run the Clean-URL Server (Recommended)
```powershell
node server.js
```
Open in your browser (no `.html` extension needed):
- `http://localhost:8080/` (also `/dashboard`, `/registrar`, `/aclc`)

### Run Automated Tests & Syntax Checks
```powershell
Get-ChildItem -Recurse -Filter *.js | ForEach-Object { node --check $_.FullName }
node --test tests/sms.test.js
```

---

## 2. Environment Setup (`.env` & Database)

Copy `.env.example` to `.env` (already scaffolded in the root and ignored by `.gitignore`) and fill in only the integrations you want to enable:

| Variable | Purpose | Behavior When Blank |
|---|---|---|
| `DATABASE_URL` / `DB_*` | PostgreSQL / MySQL connection string & credentials | App runs in offline `localStorage` mode |
| `API_BASE_URL` | Backend REST API base URL for `db/client.js` | `ACLC.db.isConnected()` returns `false` |
| `AUTH_REQUIRED` | Enables `#loginGate` (`true` by default) | Set `false` to bypass login |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY` | Supabase Email Auth (`/auth/v1/token?grant_type=password`) | Falls back to local demo login |
| `GOOGLE_CALENDAR_ID`, `GOOGLE_CALENDAR_API_KEY` | Google Calendar API v3 event sync | Shows animated empty-state cat |
| `GOOGLE_APPS_SCRIPT_CALENDAR_URL` | Alternative Google Apps Script Web App for calendar | Takes precedence over Calendar API v3 |
| `GOOGLE_APPS_SCRIPT_GMAIL_URL`, `GMAIL_SUBJECT_PREFIX` | Polls Gmail every 60s for `[ACLC-ENROLL] <Program> - <Name>` | No automatic email intake |

### Database Schema (`db/schema.sql`)
Apply [db/schema.sql](db/schema.sql) to your PostgreSQL or MySQL instance to provision all 7 core tables:
- `students` (`id`, `last_name`, `first_name`, `middle_name`, `program`, `year_level`, `section`, `email`, `contact_no`, `status`)
- `applications` (`id`, `student_name`, `program`, `date_applied`, `status`, `academic_year`, `semester`)
- `courses` (`code`, `title`, `program`, `units`, `section`, `schedule`, `room`, `instructor_id`, `enrolled_count`, `capacity`)
- `faculty` (`id`, `full_name`, `department`, `designation`, `units_load`, `email`, `status`)
- `attendance` (`id`, `student_id`, `course_code`, `attendance_date`, `status`)
- `grades` (`id`, `student_id`, `course_code`, `midterm`, `final_grade`, `remarks`)
- `payments` (`or_number`, `student_id`, `amount`, `payment_type`, `paid_at`, `status`)

---

## 3. System Architecture & End-to-End Workflow

```mermaid
flowchart TD
    User["Registrar Admin"] -->|"1. Sign In"| Auth{"Supabase / Auth Check"}
    Auth -->|"Verified"| Loader["ACLC Seal Rim Loader (0% -> 100%)"]
    Loader --> Identity["Dynamic Name + 1 of 5 Avatars + Time/Holiday Sky"]
    Identity --> Store["ACLC.store (State + localStorage v2)"]

    subgraph External ["External Integrations (.env)"]
        GCal["Google Calendar API / Apps Script"] -->|"fetchAcademicCalendar()"| Store
        Gmail["Gmail Apps Script ([ACLC-ENROLL])"] -->|"60s Auto-Poll -> For Review + Alert"| Store
        Backend["REST API + SQL DB (db/schema.sql)"] <-->|"db/client.js (fetch)"| API["js/services/api.js"]
    end

    Store <-->|"subscribe / dispatch"| Panels["10 Modular UI Panels"]
    API <--> Store

    subgraph Excel ["Excel Round-Trip Workflow"]
        Export["Download Excel (Full Workbook or Single Sheet)"] --> EditXls["Edit Rows in Excel (.xls)"]
        EditXls --> Preview["Pre-Import Review (+New vs Duplicates Skipped)"]
        Preview -->|"Confirm"| Merge["Append New Keys Only + Save Snapshot"]
        Merge -->|"Mistake?"| Revert["1-Click Revert Import"]
    end

    Panels <--> Excel
```

### Login, Identity & Time-of-Day Theme Flow

```mermaid
sequenceDiagram
    participant U as Registrar User
    participant L as #loginGate & #authLoaderOverlay
    participant S as Supabase Auth / sessionStorage
    participant UI as Header, Greeting & Campus Banner

    U->>L: Enter Email & Password
    L->>S: POST /auth/v1/token?grant_type=password (if configured)
    S-->>L: access_token + user_metadata.full_name
    L->>L: Animate ACLC Seal Rim 0% -> 100% (650ms)
    L->>UI: Derive display name + hash email to avatar-1..5.png
    UI->>UI: Apply Time/Holiday Sky & Text Hue (Morning/Noon/Afternoon/Night/Holiday)
```

---

## 4. Chunked File Structure

| Layer | Files | Responsibility |
|---|---|---|
| **Server & Entry** | `server.js`, `aclc_college_ormoc_city_student_management_system.html` | Clean-URL HTTP server (`/`), semantic HTML shell, modals, drawer, login & loader overlays |
| **Config & DB** | `.env`, `.env.example`, `config/env.js`, `db/client.js`, `db/schema.sql` | Runtime env loader (`window.__ENV__`), offline-safe REST adapter, SQL schema |
| **CSS** | `css/tokens.css`, `css/base.css`, `css/components.css`, `css/animations.css` | Design tokens, global readability/contrast rules, tactile 3D buttons, GSAP/GPU keyframes |
| **Core & Data** | `js/data/seed.js`, `js/core/store.js`, `js/core/motion.js` | 0-population empty seed, `demoSeed`, reactive store + `localStorage` persistence, GSAP choreography |
| **Services** | `js/services/api.js`, `js/services/documents.js` | Multi-sheet/single-sheet Excel XML builder, duplicate-safe parser, Google Calendar & Gmail sync, 1-glance clearance & printable COR/Grade Slip/SOA |
| **Panels** | `js/panels/*.js` (`overview`, `students`, `enrollment`, `courses`, `faculty`, `attendance`, `grades`, `payments`, `reports`, `settings`) | Self-contained panel renderers with search, sorting, CRUD, and empty states |
| **Assets & Tests** | `assets/aclc-logo.webp`, `assets/campus-architecture.png`, `assets/empty-cat.gif`, `assets/favicon.png`, `assets/avatars/avatar-1..5.png`, `tests/sms.test.js` | Branded visuals, animated B&W transparent empty-state cat, 16 automated Node tests |

---

## 5. How Every Feature & Logic Works

### A. KPI Math & Enrollment Overview Chart (`js/core/store.js`, `js/panels/overview.js`)
- **0-Population Default**: Starts with `0` across all KPIs and empty arrays (`[]`) for all 7 tables.
- **`recomputeKpisAndChart()`** runs automatically on **Add**, **Update**, **Delete**, **Payment**, **Excel Import**, and **Revert**:
  - **Total Students** = `state.students.length`
  - **Enrolled This Semester** = count of `students` where `status` is `'Enrolled'` or `'Approved'`
  - **Pending Applications** = count of `applications` where `status` is `'For Review'` or `'Incomplete'`
  - **Outstanding Balance** = sum of `amount` for `payments` where `status !== 'Cleared'` (and `recordPayment` subtracts cleared amounts)
  - **Monthly Chart**: Tallies `applications` by month (`Jan`–`Dec`) and `students` into `enrollmentDatasets[academicYear]`. `renderBarChart()` dynamically scales `#chartYAxis` (`0` to `maxVal`) so small or large datasets always render clearly.

### B. Clickable Column-Header Sorting (All 7 Data Panels)
- **Enrollment Queue**: Clicking **Status** or **Action** cycles urgency (`For Review` → `Incomplete` → `Approved` → default). Clicking **Applicant**, **Student ID**, **Program**, or **Date Applied** cycles `↑` → `↓` → default.
- **Students, Courses & Sections, Faculty, Attendance, Grades, Payments**: Powered by shared `ACLC.utils.sortByState`, `nextSortState`, and `sortArrow`, clicking any column header cycles ascending (`↑`), descending (`↓`), and default order.

### C. Excel Round-Trip (Branded Export, Pre-Import Review, Duplicate Protection & Revert)
- **Branded Multi-Color Excel**: `buildExcelWorkbook()` prepends an `ACLC COLLEGE ORMOC CITY` banner row and styles each column header with a distinct color (`ColHdr0`–`ColHdr9`).
- **Full vs. Single-Sheet Export**: **Reports → Download Excel** exports all 8 sheets (`Campus Summary` + 7 tables); **Export Excel** on any individual panel exports only that panel's sheet.
- **Pre-Import Review**: Selecting a `.xls` file parses all sheets via `previewExcelWorkbook()`, displaying `+N new` vs `N duplicates skipped` per table before committing.
- **Append-Only Duplicate Guard & Revert**: `importWorkbookData()` snapshots state before importing, skips any primary key already in the store (`id`, `code`, `orNumber`, `studentId::course`), appends only new records, and allows **1-click Revert Import** (`revertLastImport()`).

### D. Full CRUD, Attendance Lock & Settings-Driven Options
- **CRUD**: Add applications in **Enrollment**; edit/delete students in the **Student Record** drawer; approve/delete in **Enrollment**; delete in **Courses**, **Faculty**, **Grades**, and **Payments**.
- **Attendance Lock/Auto-Lock**: **Attendance Log** starts locked. Clicking the lock icon (`#attLockToggleBtn`) unlocks the row toggles; clicking `Present`, `Late`, or `Absent` saves the status and automatically re-locks.
- **Settings**: Add/remove **Academic Programs** and **Payment Types** dynamically; switch across 5 academic years (`2025-2026` down to `2021-2022`), reflected in the header breadcrumb (`#breadcrumbTerm`).

### E. 1-Glance Clearance & Printable Official Documents (`js/services/documents.js`)
- `getStudentClearance(studentId)` checks **Requirements** (`Incomplete`/`Pending`), **Academics** (failing grades `> 3.00` + GWA), and **Cashier** (pending payments) to display `Cleared` or `On Hold (N)` with 1-click **Resolve** jumps.
- Inside any student drawer, **Print COR**, **Grade Slip**, and **Statement of Account** open a print-ready sheet with the ACLC seal and signature blocks.
