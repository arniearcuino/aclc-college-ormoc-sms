/**
 * Database Client Adapter Placeholder
 * Replace or extend these stub methods with your PostgreSQL, Supabase,
 * or REST backend client using ACLC.env.DATABASE_URL / ACLC.env.API_BASE_URL.
 */
(function (global) {
  'use strict';

  const ACLC = (global.ACLC = global.ACLC || {});

  ACLC.db = {
    isConnected: function () {
      return Boolean(ACLC.env && ACLC.env.hasRemoteApi());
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
