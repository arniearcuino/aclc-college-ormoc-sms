-- ============================================================================
-- ACLC College Ormoc City — Student Management System
-- Supabase PostgreSQL Migration (RLS + Authenticated Policies)
-- Run in Supabase SQL Editor (Project: prrsqfuhjfrlretdrzxu)
-- ============================================================================

-- 1. Students
CREATE TABLE IF NOT EXISTS public.students (
  id              VARCHAR(24) PRIMARY KEY,
  name            VARCHAR(180) NOT NULL,
  program         VARCHAR(16) NOT NULL,
  year            VARCHAR(24) NOT NULL,
  section         VARCHAR(32),
  email           VARCHAR(160),
  status          VARCHAR(32) NOT NULL DEFAULT 'Enrolled',
  withdrawn_date  TIMESTAMPTZ,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Applications & Enrollment
CREATE TABLE IF NOT EXISTS public.applications (
  id              VARCHAR(24) PRIMARY KEY,
  name            VARCHAR(180) NOT NULL,
  program         VARCHAR(16) NOT NULL,
  date            VARCHAR(40) NOT NULL,
  status          VARCHAR(32) NOT NULL DEFAULT 'For Review',
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Courses & Sections
CREATE TABLE IF NOT EXISTS public.courses (
  code            VARCHAR(24) PRIMARY KEY,
  title           VARCHAR(160) NOT NULL,
  program         VARCHAR(16) NOT NULL,
  units           INT NOT NULL DEFAULT 3,
  section         VARCHAR(32) NOT NULL,
  schedule        VARCHAR(64),
  room            VARCHAR(32),
  instructor      VARCHAR(120),
  enrolled        INT NOT NULL DEFAULT 0,
  capacity        INT NOT NULL DEFAULT 45
);

-- 4. Faculty
CREATE TABLE IF NOT EXISTS public.faculty (
  id              VARCHAR(24) PRIMARY KEY,
  name            VARCHAR(160) NOT NULL,
  department      VARCHAR(32) NOT NULL,
  designation     VARCHAR(64) NOT NULL,
  load_units      INT NOT NULL DEFAULT 0,
  email           VARCHAR(160),
  status          VARCHAR(24) NOT NULL DEFAULT 'Active'
);

-- 5. Attendance Records
CREATE TABLE IF NOT EXISTS public.attendance (
  id              BIGSERIAL PRIMARY KEY,
  student_id      VARCHAR(24) NOT NULL,
  name            VARCHAR(180) NOT NULL,
  course          VARCHAR(24) NOT NULL,
  section         VARCHAR(32),
  status          VARCHAR(16) NOT NULL,
  UNIQUE (student_id, course)
);

-- 6. Grades (4-Period: Prelim, Midterm, Pre-Final, Final)
CREATE TABLE IF NOT EXISTS public.grades (
  id              BIGSERIAL PRIMARY KEY,
  student_id      VARCHAR(24) NOT NULL,
  name            VARCHAR(180) NOT NULL,
  course          VARCHAR(24) NOT NULL,
  prelim          NUMERIC(4,2),
  midterm         NUMERIC(4,2),
  prefinal        NUMERIC(4,2),
  final           NUMERIC(4,2),
  remarks         VARCHAR(24) DEFAULT 'In Progress',
  UNIQUE (student_id, course)
);

-- 7. Payments & Ledger
CREATE TABLE IF NOT EXISTS public.payments (
  or_number       VARCHAR(32) PRIMARY KEY,
  student_id      VARCHAR(24) NOT NULL,
  student_name    VARCHAR(180) NOT NULL,
  type            VARCHAR(64) NOT NULL,
  exam_period     VARCHAR(24) NOT NULL DEFAULT 'Prelim',
  amount          NUMERIC(12,2) NOT NULL,
  date            VARCHAR(40) NOT NULL,
  status          VARCHAR(24) NOT NULL DEFAULT 'Cleared'
);

-- 8. Academic Calendar
CREATE TABLE IF NOT EXISTS public.calendar (
  id              BIGSERIAL PRIMARY KEY,
  month           VARCHAR(12) NOT NULL,
  day             VARCHAR(8) NOT NULL,
  title           VARCHAR(180) NOT NULL,
  range           VARCHAR(80) NOT NULL,
  UNIQUE (month, day, title)
);

-- ============================================================================
-- Row-Level Security (RLS) & Data API Role Grants
-- ============================================================================
REVOKE ALL ON public.students, public.applications, public.courses, public.faculty,
  public.attendance, public.grades, public.payments, public.calendar FROM anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.students, public.applications,
  public.courses, public.faculty, public.attendance, public.grades,
  public.payments, public.calendar TO authenticated;

GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.faculty ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grades ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.calendar ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated registrar access" ON public.students;
CREATE POLICY "Authenticated registrar access" ON public.students FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated registrar access" ON public.applications;
CREATE POLICY "Authenticated registrar access" ON public.applications FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated registrar access" ON public.courses;
CREATE POLICY "Authenticated registrar access" ON public.courses FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated registrar access" ON public.faculty;
CREATE POLICY "Authenticated registrar access" ON public.faculty FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated registrar access" ON public.attendance;
CREATE POLICY "Authenticated registrar access" ON public.attendance FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated registrar access" ON public.grades;
CREATE POLICY "Authenticated registrar access" ON public.grades FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated registrar access" ON public.payments;
CREATE POLICY "Authenticated registrar access" ON public.payments FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated registrar access" ON public.calendar;
CREATE POLICY "Authenticated registrar access" ON public.calendar FOR ALL TO authenticated USING (true) WITH CHECK (true);
