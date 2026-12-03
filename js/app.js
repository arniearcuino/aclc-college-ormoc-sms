/**
 * Main Application Bootstrapper
 * Wires sidebar navigation, panel switching, global search, modals, drawers, and CSV export.
 */
(function (global) {
  'use strict';

  const ACLC = (global.ACLC = global.ACLC || {});

  function downloadRegistrarExcel() {
    const xlsContent = ACLC.api.exportRegistrarExcel();
    const blob = new Blob([xlsContent], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'ACLC_Ormoc_Registrar_Report.xls';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    ACLC.motion.showToast('Excel report downloaded');
  }

  function downloadApplicationsCSV() {
    downloadRegistrarExcel();
  }

  function downloadSheetExcel(sheetName) {
    if (!ACLC.api || typeof ACLC.api.exportSingleSheetExcel !== 'function') return;
    const xlsContent = ACLC.api.exportSingleSheetExcel(sheetName);
    if (!xlsContent) return;
    const blob = new Blob([xlsContent], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ACLC_Ormoc_${sheetName.replace(/\s+/g, '_')}.xls`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    ACLC.motion.showToast(`${sheetName} Excel sheet downloaded`);
  }

  ACLC.downloadRegistrarExcel = downloadRegistrarExcel;
  ACLC.downloadApplicationsCSV = downloadApplicationsCSV;
  ACLC.downloadSheetExcel = downloadSheetExcel;

  function switchPanel(sectionName) {
    const overviewView = document.getElementById('overviewPanel');
    const dynamicView = document.getElementById('dynamicPanel');
    const breadcrumbCurrent = document.getElementById('breadcrumbCurrent');
    if (!overviewView || !dynamicView) return;

    ACLC.store.setActiveNav(sectionName);
    if (breadcrumbCurrent) breadcrumbCurrent.textContent = sectionName;

    if (sectionName === 'Overview') {
      dynamicView.classList.add('hidden');
      overviewView.classList.remove('hidden');
      ACLC.panels.Overview.render();
      ACLC.panels.Overview.renderChart(ACLC.store.getState().selectedYearChart);
      ACLC.motion.animatePanelSwitch(overviewView);
    } else {
      overviewView.classList.add('hidden');
      dynamicView.classList.remove('hidden');
      const panelMod = ACLC.panels[sectionName];
      if (panelMod && typeof panelMod.render === 'function') {
        panelMod.render(dynamicView);
      }
      ACLC.motion.animatePanelSwitch(dynamicView);
    }
  }

  function renderBreadcrumbTerm() {
    const el = document.getElementById('breadcrumbTerm');
    if (!el) return;
    const { settings } = ACLC.store.getState();
    el.textContent = `AY ${settings.academicYear.replace('-', '–')} (${settings.semester})`;
  }

  function syncProgramSelects() {
    const sel = document.getElementById('newStudentProgram');
    if (!sel) return;
    const programs = ACLC.store.getState().settings.programs || ['BSIT', 'BSBA', 'BSED'];
    const prev = sel.value;
    sel.innerHTML = programs.map((p) => `<option value="${ACLC.utils.escapeHtml(p)}">${ACLC.utils.escapeHtml(p)}</option>`).join('');
    if (programs.includes(prev)) sel.value = prev;
  }

  function renderNotifications() {
    const badge = document.getElementById('notifBadge');
    const list = document.getElementById('notifList');
    if (!badge || !list) return;
    const items = ACLC.store.getState().notifications || [];
    const esc = ACLC.utils.escapeHtml;

    if (items.length === 0) {
      badge.classList.add('hidden');
      badge.textContent = '0';
      list.innerHTML = ACLC.utils.emptyCatHtml('No alerts yet. Connect Gmail in .env to auto-sync.');
    } else {
      badge.classList.remove('hidden');
      badge.textContent = String(items.length);
      list.innerHTML = items.map((n) => `
        <div class="px-4 py-2.5 hover:bg-[#F8FAFC]">
          <p class="font-semibold text-[#0A1D42]">${esc(n.title)}</p>
          <p class="text-[#64748B] mt-0.5">${esc(n.message)}</p>
        </div>
      `).join('');
    }
  }

  function initLoginGate() {
    const gate = document.getElementById('loginGate');
    const form = document.getElementById('loginForm');
    if (!gate || !form) return;
    const authRequired = !ACLC.env || ACLC.env.AUTH_REQUIRED !== false;
    const authedUser = typeof global.sessionStorage !== 'undefined' ? global.sessionStorage.getItem('aclc_registrar_user') : 'Registrar Admin';

    if (authRequired && !authedUser) {
      gate.classList.remove('hidden');
      gate.classList.add('flex');
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const user = (document.getElementById('loginUsername')?.value || '').trim();
      const pass = (document.getElementById('loginPassword')?.value || '').trim();
      const errEl = document.getElementById('loginError');
      if (!user || !pass) return;

      if (ACLC.env && ACLC.env.hasSupabaseAuth && ACLC.env.hasSupabaseAuth()) {
        try {
          const res = await fetch(`${ACLC.env.SUPABASE_URL}/auth/v1/token?grant_type=password`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              apikey: ACLC.env.SUPABASE_ANON_KEY
            },
            body: JSON.stringify({ email: user, password: pass })
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok || !data.access_token) {
            if (errEl) { errEl.textContent = data.error_description || data.msg || 'Invalid Supabase email or password.'; errEl.classList.remove('hidden'); }
            return;
          }
          if (typeof global.sessionStorage !== 'undefined') {
            global.sessionStorage.setItem('aclc_supabase_token', data.access_token);
          }
        } catch (_) {
          if (errEl) { errEl.textContent = 'Unable to reach Supabase auth.'; errEl.classList.remove('hidden'); }
          return;
        }
      } else if (ACLC.env && ACLC.env.AUTH_ENDPOINT) {
        try {
          const res = await fetch(ACLC.env.AUTH_ENDPOINT, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: user, password: pass })
          });
          if (!res.ok) {
            if (errEl) { errEl.textContent = 'Invalid registrar credentials.'; errEl.classList.remove('hidden'); }
            return;
          }
        } catch (_) {
          if (errEl) { errEl.textContent = 'Unable to reach auth server.'; errEl.classList.remove('hidden'); }
          return;
        }
      }

      if (typeof global.sessionStorage !== 'undefined') {
        global.sessionStorage.setItem('aclc_registrar_user', user);
      }
      gate.classList.add('hidden');
      gate.classList.remove('flex');
      ACLC.motion.showToast(`Signed in as ${user}`);
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initLoginGate();
    renderBreadcrumbTerm();
    syncProgramSelects();
    renderNotifications();

    // Initial Overview Render + Choreographed Entrance
    ACLC.panels.Overview.render();
    ACLC.panels.Overview.renderChart(ACLC.store.getState().selectedYearChart);
    ACLC.motion.animateOverviewEntrance();
    if (ACLC.api && typeof ACLC.api.fetchAcademicCalendar === 'function') {
      ACLC.api.fetchAcademicCalendar();
    }
    if (ACLC.api && typeof ACLC.api.fetchGmailApplications === 'function') {
      ACLC.api.fetchGmailApplications();
      if (ACLC.env && ACLC.env.hasGmailApi && ACLC.env.hasGmailApi()) {
        setInterval(() => ACLC.api.fetchGmailApplications(), 60000);
      }
    }

    // Subscribe to store updates for Overview KPIs & active dynamic panel
    ACLC.store.subscribe((state, topic) => {
      if (topic === 'settings') {
        renderBreadcrumbTerm();
        syncProgramSelects();
      }
      if (topic === 'notifications') {
        renderNotifications();
      }
      if (topic === 'applications' || topic === 'payments' || topic === 'settings' || topic === 'search' || topic === 'import' || topic === 'calendar') {
        if (state.activeNav === 'Overview') {
          ACLC.panels.Overview.render();
          ACLC.panels.Overview.renderChart(state.selectedYearChart);
        } else {
          const dynamicView = document.getElementById('dynamicPanel');
          const panelMod = ACLC.panels[state.activeNav];
          if (dynamicView && panelMod && typeof panelMod.render === 'function') {
            panelMod.render(dynamicView);
          }
        }
      }
    });

    // Year Selector
    document.getElementById('yearSelect')?.addEventListener('change', (e) => {
      ACLC.store.setSelectedYearChart(e.target.value);
      ACLC.panels.Overview.renderChart(e.target.value);
    });

    // Live Search
    const searchInput = document.getElementById('globalSearch');
    searchInput?.addEventListener('input', (e) => {
      ACLC.store.setSearchQuery(e.target.value);
    });

    // Sidebar Navigation
    const navItems = document.querySelectorAll('.nav-item');
    const sidebar = document.getElementById('sidebar');
    const backdrop = document.getElementById('mobileBackdrop');

    function closeMobileSidebar() {
      sidebar?.classList.add('-translate-x-full');
      backdrop?.classList.add('hidden');
    }

    navItems.forEach((btn) => {
      btn.addEventListener('click', () => {
        navItems.forEach((b) => {
          b.classList.remove('bg-[#243554]', 'text-white');
          b.classList.add('text-[#CBD5E1]', 'hover:bg-white/[0.06]', 'hover:text-white');
          b.querySelector('.nav-indicator')?.classList.add('hidden');
        });
        btn.classList.add('bg-[#243554]', 'text-white');
        btn.classList.remove('text-[#CBD5E1]', 'hover:bg-white/[0.06]', 'hover:text-white');
        btn.querySelector('.nav-indicator')?.classList.remove('hidden');

        const sectionName = btn.getAttribute('data-nav');
        switchPanel(sectionName);
        closeMobileSidebar();
      });
    });

    // Mobile Drawer
    document.getElementById('mobileMenuBtn')?.addEventListener('click', () => {
      sidebar?.classList.remove('-translate-x-full');
      backdrop?.classList.remove('hidden');
    });
    backdrop?.addEventListener('click', closeMobileSidebar);

    // Notification Dropdown + Gmail Sync / Clear
    const notifBtn = document.getElementById('notifBtn');
    const notifDropdown = document.getElementById('notifDropdown');
    const profileBtn = document.getElementById('profileBtn');
    const profileDropdown = document.getElementById('profileDropdown');

    notifBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      profileDropdown?.classList.add('hidden');
      notifDropdown?.classList.toggle('hidden');
    });
    notifDropdown?.addEventListener('click', (e) => e.stopPropagation());

    profileBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      notifDropdown?.classList.add('hidden');
      const emailEl = document.getElementById('profileEmailLabel');
      const savedUser = typeof global.sessionStorage !== 'undefined' ? global.sessionStorage.getItem('aclc_registrar_user') : '';
      if (emailEl && savedUser) emailEl.textContent = savedUser;
      profileDropdown?.classList.toggle('hidden');
    });
    profileDropdown?.addEventListener('click', (e) => e.stopPropagation());

    document.addEventListener('click', () => {
      notifDropdown?.classList.add('hidden');
      profileDropdown?.classList.add('hidden');
    });

    document.getElementById('notifClearBtn')?.addEventListener('click', () => {
      ACLC.store.clearNotifications();
    });

    // Modals & Backdrop Close
    document.getElementById('openAddStudentBtn')?.addEventListener('click', () => {
      syncProgramSelects();
      ACLC.motion.openModal('addStudentModal');
    });
    document.getElementById('openCreateReportBtn')?.addEventListener('click', () => {
      const { kpis } = ACLC.store.getState();
      const repTotal = document.getElementById('repTotalStudents');
      const repEnrolled = document.getElementById('repEnrolledStudents');
      const repPending = document.getElementById('repPendingApps');
      const repBalance = document.getElementById('repOutstandingBalance');
      if (repTotal) repTotal.textContent = kpis.totalStudents.toLocaleString();
      if (repEnrolled) repEnrolled.textContent = kpis.enrolledThisSemester.toLocaleString();
      if (repPending) repPending.textContent = kpis.pendingApplications.toLocaleString();
      if (repBalance) repBalance.textContent = ACLC.utils.formatPeso(kpis.outstandingBalance);
      ACLC.motion.openModal('createReportModal');
    });

    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => ACLC.motion.closeModal(btn.getAttribute('data-close-modal')));
    });

    ['addStudentModal', 'createReportModal'].forEach((modalId) => {
      const modalEl = document.getElementById(modalId);
      modalEl?.addEventListener('click', (e) => {
        if (e.target === modalEl) ACLC.motion.closeModal(modalId);
      });
    });

    // Slide-Over Drawer Close
    document.getElementById('detailDrawerBackdrop')?.addEventListener('click', () => ACLC.motion.closeDrawer());
    document.getElementById('detailDrawerCloseBtn')?.addEventListener('click', () => ACLC.motion.closeDrawer());

    // Escape key closes open overlays (drawer, modals, dropdown)
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      notifDropdown?.classList.add('hidden');
      const drawer = document.getElementById('detailDrawer');
      if (drawer && !drawer.classList.contains('hidden')) ACLC.motion.closeDrawer();
      ['addStudentModal', 'createReportModal'].forEach((modalId) => {
        const m = document.getElementById(modalId);
        if (m && !m.classList.contains('hidden')) ACLC.motion.closeModal(modalId);
      });
    });

    // Add Student Form Submission
    document.getElementById('addStudentForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('newStudentName').value.trim();
      const program = document.getElementById('newStudentProgram').value;
      const status = document.getElementById('newStudentStatus').value;
      if (!name) return;

      const created = await ACLC.api.createStudentApplication({ name, program, status });
      if (created) {
        ACLC.motion.pulseElement(document.getElementById('kpiTotalStudents'));
        ACLC.motion.pulseElement(document.getElementById('kpiPendingApps'));
        e.target.reset();
        ACLC.motion.closeModal('addStudentModal');
        ACLC.motion.showToast(`Added ${created.name} (${created.id})`);
      }
    });

    // Per-panel single-sheet Excel export (delegated)
    document.getElementById('dynamicPanel')?.addEventListener('click', (e) => {
      const btn = e.target.closest && e.target.closest('[data-export-sheet]');
      if (!btn) return;
      downloadSheetExcel(btn.getAttribute('data-export-sheet'));
    });

    // Download CSV / Excel
    document.getElementById('downloadCsvBtn')?.addEventListener('click', downloadApplicationsCSV);

    // View All Applications -> Switch to Enrollment Queue
    document.getElementById('viewAllAppsBtn')?.addEventListener('click', () => {
      const enrollNav = document.querySelector('.nav-item[data-nav="Enrollment"]');
      enrollNav?.click();
    });

    // View Full Calendar -> Open Calendar Drawer
    document.getElementById('viewCalendarBtn')?.addEventListener('click', () => {
      const { calendar, settings } = ACLC.store.getState();
      const esc = ACLC.utils.escapeHtml;
      ACLC.motion.openDrawer(`AY ${esc(settings.academicYear)} Calendar`, `
        <div class="space-y-4">
          ${calendar.map((ev) => `
            <div class="flex items-center gap-3 pb-3 border-b border-[#E2E8F0]">
              <div class="w-10 text-center shrink-0">
                <div class="text-[10px] font-semibold uppercase text-[#475569]">${esc(ev.month)}</div>
                <div class="text-[18px] font-bold text-[#C82333] tabular-nums">${esc(ev.day)}</div>
              </div>
              <div class="w-[2px] h-8 bg-[#2563EB] shrink-0"></div>
              <div>
                <div class="text-[14px] font-bold text-[#0A1D42]">${esc(ev.title)}</div>
                <div class="text-[12.5px] text-[#64748B] tabular-nums">${esc(ev.range)}</div>
              </div>
            </div>
          `).join('')}
        </div>
      `);
    });

    document.getElementById('signOutBtn')?.addEventListener('click', () => {
      profileDropdown?.classList.add('hidden');
      const gate = document.getElementById('loginGate');
      if (typeof global.sessionStorage !== 'undefined') {
        global.sessionStorage.removeItem('aclc_registrar_user');
        global.sessionStorage.removeItem('aclc_supabase_token');
      }
      if (gate) {
        gate.classList.remove('hidden');
        gate.classList.add('flex');
      }
      ACLC.motion.showToast('Signed out of Registrar Portal');
    });
  });
})(typeof window !== 'undefined' ? window : globalThis);
