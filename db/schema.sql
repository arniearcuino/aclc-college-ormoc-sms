-- ============================================================================
-- ACLC College Ormoc City — Student Management System
-- Database Schema Placeholder (PostgreSQL / MySQL compatible starter)
-- Connect via .env (DATABASE_URL) when backend is ready.
-- ============================================================================

-- 1. Students
CREATE TABLE IF NOT EXISTS students (
  id              VARCHAR(24) PRIMARY KEY,
  last_name       VARCHAR(100) NOT NULL,
  first_name      VARCHAR(100) NOT NULL,
  middle_name     VARCHAR(100),
  program         VARCHAR(16) NOT NULL,
  year_level      VARCHAR(16) NOT NULL,
  section         VARCHAR(32),
  email           VARCHAR(160),
  contact_no      VARCHAR(32),
  status          VARCHAR(32) NOT NULL DEFAULT 'Enrolled',
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Applications & Enrollment
CREATE TABLE IF NOT EXISTS applications (
  id              VARCHAR(24) PRIMARY KEY,
  student_name    VARCHAR(180) NOT NULL,
  program         VARCHAR(16) NOT NULL,
  date_applied    DATE NOT NULL,
  status          VARCHAR(32) NOT NULL DEFAULT 'For Review',
  academic_year   VARCHAR(16) NOT NULL,
  semester        VARCHAR(24) NOT NULL
);

-- 3. Courses & Sections
CREATE TABLE IF NOT EXISTS courses (
  code            VARCHAR(24) PRIMARY KEY,
  title           VARCHAR(160) NOT NULL,
  program         VARCHAR(16) NOT NULL,
  units           INT NOT NULL,
  section         VARCHAR(32) NOT NULL,
  schedule        VARCHAR(64),
  room            VARCHAR(32),
  instructor_id   VARCHAR(24),
  enrolled_count  INT DEFAULT 0,
  capacity        INT DEFAULT 45
);

-- 4. Faculty
CREATE TABLE IF NOT EXISTS faculty (
  id              VARCHAR(24) PRIMARY KEY,
  full_name       VARCHAR(160) NOT NULL,
  department      VARCHAR(32) NOT NULL,
  designation     VARCHAR(64) NOT NULL,
  units_load      INT DEFAULT 0,
  email           VARCHAR(160),
  status          VARCHAR(24) DEFAULT 'Active'
);

-- 5. Attendance Records
CREATE TABLE IF NOT EXISTS attendance (
  id              SERIAL PRIMARY KEY,
  student_id      VARCHAR(24) NOT NULL,
  course_code     VARCHAR(24) NOT NULL,
  attendance_date DATE NOT NULL,
  status          VARCHAR(16) NOT NULL -- Present | Late | Absent
);

-- 6. Grades
CREATE TABLE IF NOT EXISTS grades (
  id              SERIAL PRIMARY KEY,
  student_id      VARCHAR(24) NOT NULL,
  course_code     VARCHAR(24) NOT NULL,
  midterm         DECIMAL(4,2),
  final_grade     DECIMAL(4,2),
  remarks         VARCHAR(24)
);

-- 7. Payments & Ledger
CREATE TABLE IF NOT EXISTS payments (
  or_number       VARCHAR(32) PRIMARY KEY,
  student_id      VARCHAR(24) NOT NULL,
  amount          DECIMAL(12,2) NOT NULL,
  payment_type    VARCHAR(48) NOT NULL,
  paid_at         DATE NOT NULL,
  status          VARCHAR(24) NOT NULL
);
