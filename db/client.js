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

    pushTablesToSupabase: async function (tables) {
      if (!this.isSupabaseConnected() || !tables || typeof tables !== 'object') return false;
      const specs = [
        {
          key: 'students',
          path: 'students?on_conflict=id',
          map: (r) => ({ id: r.id, name: r.name, program: r.program, year: r.year, section: r.section || '', email: r.email || '', status: r.status || 'Enrolled', withdrawn_date: r.withdrawnDate || null })
        },
        {
          key: 'applications',
          path: 'applications?on_conflict=id',
          map: (r) => ({ id: r.id, name: r.name, program: r.program, date: r.date, status: r.status || 'For Review' })
        },
        {
          key: 'courses',
          path: 'courses?on_conflict=code',
          map: (r) => ({ code: r.code, title: r.title, program: r.program, units: Number(r.units) || 3, section: r.section || '', schedule: r.schedule || '', room: r.room || '', instructor: r.instructor || '', enrolled: Number(r.enrolled) || 0, capacity: Number(r.capacity) || 45 })
        },
        {
          key: 'faculty',
          path: 'faculty?on_conflict=id',
          map: (r) => ({ id: r.id, name: r.name, department: r.department, designation: r.designation, load_units: Number(r.loadUnits) || 0, email: r.email || '', status: r.status || 'Active' })
        },
        {
          key: 'attendance',
          path: 'attendance?on_conflict=student_id,course',
          map: (r) => ({ student_id: r.studentId, name: r.name, course: r.course, section: r.section || '', status: r.status || 'Present' })
        },
        {
          key: 'grades',
          path: 'grades?on_conflict=student_id,course',
          map: (r) => ({ student_id: r.studentId, name: r.name, course: r.course, prelim: r.prelim ?? null, midterm: r.midterm ?? null, prefinal: r.prefinal ?? null, final: r.final ?? null, remarks: r.remarks || 'In Progress' })
        },
        {
          key: 'payments',
          path: 'payments?on_conflict=or_number',
          map: (r) => ({ or_number: r.orNumber, student_id: r.studentId, student_name: r.studentName, type: r.type, exam_period: r.examPeriod || 'Prelim', amount: Number(r.amount) || 0, date: r.date, status: r.status || 'Cleared' })
        },
        {
          key: 'calendar',
          path: 'calendar?on_conflict=month,day,title',
          map: (r) => ({ month: r.month, day: r.day, title: r.title, range: r.range || '' })
        }
      ];

      const tasks = specs
        .filter((sp) => Array.isArray(tables[sp.key]) && tables[sp.key].length > 0)
        .map((sp) => this.supabaseRest(sp.path, {
          method: 'POST',
          headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
          body: JSON.stringify(tables[sp.key].map(sp.map))
        }));

      if (tasks.length === 0) return false;
      const results = await Promise.all(tasks);
      return results.every((r) => r && r.ok);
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
