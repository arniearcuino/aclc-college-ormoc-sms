/**
 * Runtime Environment Loader
 * Reads configuration from window.__ENV__ (injected at deploy/server time)
 * without hardcoding database credentials or private endpoints in source files.
 */
(function (global) {
  'use strict';

  const ACLC = (global.ACLC = global.ACLC || {});
  const injected = (typeof global.__ENV__ === 'object' && global.__ENV__ !== null) ? global.__ENV__ : {};

  function getEnv(key, fallback) {
    if (Object.prototype.hasOwnProperty.call(injected, key) && injected[key] !== undefined && injected[key] !== '') {
      return injected[key];
    }
    return fallback;
  }

  ACLC.env = Object.freeze({
    APP_NAME: getEnv('APP_NAME', 'ACLC College Ormoc City — Student Management System'),
    APP_ENV: getEnv('APP_ENV', 'development'),
    APP_VERSION: getEnv('APP_VERSION', '1.0.0'),
    API_BASE_URL: getEnv('API_BASE_URL', ''),
    API_TIMEOUT_MS: Number(getEnv('API_TIMEOUT_MS', 10000)) || 10000,
    DATABASE_URL: getEnv('DATABASE_URL', ''),
    CAMPUS_CODE: getEnv('CAMPUS_CODE', 'ORMOC'),
    ACADEMIC_YEAR: getEnv('ACADEMIC_YEAR', '2025-2026'),
    ACTIVE_SEMESTER: getEnv('ACTIVE_SEMESTER', '1st Semester'),
    GOOGLE_CALENDAR_ID: getEnv('GOOGLE_CALENDAR_ID', ''),
    GOOGLE_CALENDAR_API_KEY: getEnv('GOOGLE_CALENDAR_API_KEY', ''),
    GOOGLE_APPS_SCRIPT_CALENDAR_URL: getEnv('GOOGLE_APPS_SCRIPT_CALENDAR_URL', ''),
    GOOGLE_APPS_SCRIPT_GMAIL_URL: getEnv('GOOGLE_APPS_SCRIPT_GMAIL_URL', ''),
    GMAIL_SUBJECT_PREFIX: getEnv('GMAIL_SUBJECT_PREFIX', '[ACLC-ENROLL]'),
    AUTH_REQUIRED: String(getEnv('AUTH_REQUIRED', 'true')) !== 'false',
    AUTH_ENDPOINT: getEnv('AUTH_ENDPOINT', ''),
    SUPABASE_URL: getEnv('SUPABASE_URL', ''),
    SUPABASE_ANON_KEY: getEnv('SUPABASE_ANON_KEY', ''),
    hasSupabaseAuth: function () {
      return Boolean(this.SUPABASE_URL && this.SUPABASE_ANON_KEY);
    },
    hasRemoteApi: function () {
      return Boolean(this.API_BASE_URL);
    },
    hasCalendarApi: function () {
      return Boolean(this.GOOGLE_APPS_SCRIPT_CALENDAR_URL || (this.GOOGLE_CALENDAR_ID && this.GOOGLE_CALENDAR_API_KEY));
    },
    hasGmailApi: function () {
      return Boolean(this.GOOGLE_APPS_SCRIPT_GMAIL_URL);
    }
  });
})(window);
