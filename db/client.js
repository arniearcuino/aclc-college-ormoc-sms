/**
 * Database Client Adapter Placeholder
 * Replace or extend these stub methods with your PostgreSQL, Supabase,
 * or REST backend client using ACLC.env.DATABASE_URL / ACLC.env.API_BASE_URL.
 */
(function (global) {
  'use strict';

  const ACLC = (global.ACLC = global.ACLC || {});

  function getSupabaseToken() {
    if (typeof global.sessionStorage === 'undefined') return '';
    return global.sessionStorage.getItem('aclc_supabase_token') || '';
  }

  ACLC.db = {
    isConnected: function () {
      return Boolean(ACLC.env && ACLC.env.hasRemoteApi());
    },

    isSupabaseConnected: function () {
      return Boolean(ACLC.env && ACLC.env.hasSupabaseAuth && ACLC.env.hasSupabaseAuth() && getSupabaseToken());
    },

    supabaseRest: async function (table, options) {
      if (!ACLC.env || !ACLC.env.hasSupabaseAuth || !ACLC.env.hasSupabaseAuth()) {
        return { ok: false, offline: true, data: null };
      }
      const token = getSupabaseToken();
      if (!token) return { ok: false, offline: true, data: null };

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), ACLC.env.API_TIMEOUT_MS);
      try {
        const res = await fetch(`${ACLC.env.SUPABASE_URL}/rest/v1/${table}`, {
          headers: {
            'Content-Type': 'application/json',
            apikey: ACLC.env.SUPABASE_ANON_KEY,
            Authorization: `Bearer ${token}`,
            ...(options && options.headers ? options.headers : {})
          },
          signal: controller.signal,
          ...options
        });
        const data = res.status === 204 ? null : await res.json().catch(() => null);
        return { ok: res.ok, status: res.status, offline: false, data };
      } catch (err) {
        return { ok: false, status: 0, offline: false, error: err && err.message ? err.message : 'Network error', data: null };
      } finally {
        clearTimeout(timeout);
      }
    },

    syncFromSupabase: async function () {
      if (!this.isSupabaseConnected() || !ACLC.store) return false;
      const tables = ['students', 'applications', 'courses', 'faculty', 'attendance', 'grades', 'payments', 'calendar'];
      const results = await Promise.all(tables.map((t) => this.supabaseRest(`${t}?select=*`)));
      const payload = {};
      results.forEach((res, idx) => {
        if (res && res.ok && Array.isArray(res.data)) {
          const t = tables[idx];
          if (t === 'faculty') {
            payload[t] = res.data.map((r) => ({ ...r, loadUnits: r.load_units ?? r.loadUnits ?? 0 }));
          } else if (t === 'attendance') {
            payload[t] = res.data.map((r) => ({ ...r, studentId: r.student_id ?? r.studentId }));
          } else if (t === 'grades') {
            payload[t] = res.data.map((r) => ({ ...r, studentId: r.student_id ?? r.studentId }));
          } else if (t === 'payments') {
            payload[t] = res.data.map((r) => ({
              ...r,
              orNumber: r.or_number ?? r.orNumber,
              studentId: r.student_id ?? r.studentId,
              studentName: r.student_name ?? r.studentName,
              examPeriod: r.exam_period ?? r.examPeriod ?? 'Prelim'
            }));
          } else if (t === 'students') {
            payload[t] = res.data.map((r) => ({ ...r, withdrawnDate: r.withdrawn_date ?? r.withdrawnDate }));
          } else {
            payload[t] = res.data;
          }
        }
      });
      if (Object.keys(payload).length > 0 && ACLC.store.importWorkbookData) {
        ACLC.store.importWorkbookData(payload);
        return true;
      }
      return false;
    },

    /**
     * Generic query/fetch placeholder.
     * When API_BASE_URL is configured in .env, this routes to fetch().
     */
    request: async function (endpoint, options) {
      if (!ACLC.env || !ACLC.env.hasRemoteApi()) {
        return { ok: false, offline: true, data: null };
      }

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), ACLC.env.API_TIMEOUT_MS);

      try {
        const res = await fetch(`${ACLC.env.API_BASE_URL}${endpoint}`, {
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          ...options,
        });
        const contentType = (res.headers && res.headers.get && res.headers.get('content-type')) || '';
        const isJson = contentType.includes('application/json');
        const data = res.status === 204 ? null : (isJson ? await res.json().catch(() => null) : await res.text().catch(() => null));
        return { ok: res.ok, status: res.status, offline: false, data };
      } catch (err) {
        return { ok: false, status: 0, offline: false, error: err && err.message ? err.message : 'Network error', data: null };
      } finally {
        clearTimeout(timeout);
      }
    }
  };
})(window);
