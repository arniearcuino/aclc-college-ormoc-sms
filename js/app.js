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
      list.innerHTML = ACLC.utils.emptyCatHtml('No alerts yet.');
    } else {
      badge.classList.remove('hidden');
      badge.textContent = String(items.length);
      list.innerHTML = items.map((n) => `
        <button type="button" data-notif-id="${esc(n.id)}" data-notif-nav="${esc(n.nav || 'Enrollment')}" data-notif-sid="${esc(n.studentId || '')}" class="w-full text-left px-4 py-2.5 hover:bg-[#F8FAFC] transition-colors cursor-pointer">
          <p class="font-semibold text-[#0A1D42]">${esc(n.title)}</p>
          <p class="text-[#64748B] mt-0.5">${esc(n.message)}</p>
        </button>
      `).join('');

      list.querySelectorAll('[data-notif-nav]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const notifId = btn.getAttribute('data-notif-id') || '';
          const targetNav = btn.getAttribute('data-notif-nav') || 'Enrollment';
          const sid = btn.getAttribute('data-notif-sid') || '';
          if (notifId && ACLC.store.dismissNotification) {
            ACLC.store.dismissNotification(notifId);
          }
          document.getElementById('notifDropdown')?.classList.add('hidden');
          const navBtn = document.querySelector(`.nav-item[data-nav="${targetNav}"]`);
          if (navBtn) navBtn.click();
          if (sid) {
            const app = ACLC.store.getState().applications.find((a) => a.id === sid);
            if (app && ACLC.panels.Overview && typeof ACLC.panels.Overview.openApplicationDrawer === 'function') {
              ACLC.panels.Overview.openApplicationDrawer(app);
            }
          }
        });
      });
    }
  }

  function formatNameFromEmail(email) {
    const local = String(email || '').split('@')[0] || 'Registrar';
    return local
      .split(/[._-]+/)
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
      .join(' ') || 'Registrar';
  }

  function pickAvatarForEmail(email) {
    const str = String(email || 'registrar');
    let hash = 0;
    for (let i = 0; i < str.length; i += 1) {
      hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
    }
    return `assets/avatars/avatar-${(hash % 5) + 1}.png`;
  }

  const PH_HOLIDAYS = {
    '01-01': 'Happy New Year',
    '02-25': 'Happy EDSA People Power Day',
    '04-09': 'Happy Araw ng Kagitingan',
    '05-01': 'Happy Labor Day',
    '06-12': 'Happy Independence Day',
    '08-21': 'Happy Ninoy Aquino Day',
    '11-01': 'Blessed All Saints\' Day',
    '11-30': 'Happy Bonifacio Day',
    '12-25': 'Merry Christmas',
    '12-30': 'Happy Rizal Day',
    '12-31': 'Happy New Year\'s Eve'
  };

  function getGreetingTheme(now) {
    const d = now || new Date();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const holiday = PH_HOLIDAYS[`${mm}-${dd}`];
    if (holiday) {
      return {
        phrase: holiday,
        textColor: '#991B1B',
        outlineColor: '#1E293B',
        skyGlow: 'radial-gradient(ellipse 62% 88% at 50% 42%, rgba(200, 35, 51, 0.38) 0%, rgba(250, 204, 21, 0.24) 48%, transparent 78%)'
      };
    }

    const mins = d.getHours() * 60 + d.getMinutes();
    if (mins >= 300 && mins < 690) {
      // 5:00 AM – 11:29 AM (Morning: warm yellow sunrise emanating behind building)
      return {
        phrase: 'Good morning',
        textColor: '#0A1D42',
        outlineColor: '#1E293B',
        skyGlow: 'radial-gradient(ellipse 62% 88% at 50% 42%, rgba(250, 204, 21, 0.58) 0%, rgba(254, 240, 138, 0.28) 48%, transparent 78%)'
      };
    }
    if (mins >= 690 && mins < 810) {
      // 11:30 AM – 1:29 PM (Noon: bright amber-orange light emanating behind building)
      return {
        phrase: 'Good noon',
        textColor: '#0A1D42',
        outlineColor: '#1E293B',
        skyGlow: 'radial-gradient(ellipse 62% 88% at 50% 42%, rgba(249, 115, 22, 0.50) 0%, rgba(254, 215, 170, 0.26) 48%, transparent 78%)'
      };
    }
    if (mins >= 810 && mins < 1050) {
      // 1:30 PM – 5:29 PM (Afternoon: sunset orange-red light emanating behind building)
      return {
        phrase: 'Good afternoon',
        textColor: '#0A1D42',
        outlineColor: '#1E293B',
        skyGlow: 'radial-gradient(ellipse 62% 88% at 50% 42%, rgba(220, 38, 38, 0.44) 0%, rgba(249, 115, 22, 0.26) 48%, transparent 78%)'
      };
    }
    // 5:30 PM – 4:59 AM (Evening / Night: deep dark/black twilight emanating behind building)
    return {
      phrase: mins >= 1260 || mins < 300 ? 'Good night' : 'Good evening',
      textColor: '#0A1D42',
      outlineColor: '#0F172A',
      skyGlow: 'radial-gradient(ellipse 64% 90% at 50% 42%, rgba(15, 23, 42, 0.54) 0%, rgba(30, 41, 59, 0.24) 50%, transparent 80%)'
    };
  }

  ACLC.simulatedTimeMode = ACLC.simulatedTimeMode || 'auto';

  function getSimulatedDate() {
    const mode = ACLC.simulatedTimeMode || 'auto';
    if (mode === 'morning') return new Date(2025, 4, 20, 8, 30);
    if (mode === 'noon') return new Date(2025, 4, 20, 12, 15);
    if (mode === 'afternoon') return new Date(2025, 4, 20, 15, 0);
    if (mode === 'night') return new Date(2025, 4, 20, 21, 0);
    if (mode === 'holiday') return new Date(2025, 11, 25, 10, 0);
    return new Date();
  }

  function applyRegistrarIdentity(email, explicitName) {
    const displayName = (explicitName && String(explicitName).trim()) || (email ? formatNameFromEmail(email) : 'Registrar');
    const theme = getGreetingTheme(getSimulatedDate());

    const skyEl = document.getElementById('campusSkyGlow');
    const greetEl = document.getElementById('greetingHeading');
    const labelEl = document.getElementById('profileNameLabel');
    const dropNameEl = document.getElementById('profileDropdownName');
    const emailEl = document.getElementById('profileEmailLabel');
    const avatarEl = document.getElementById('profileAvatarImg');

    if (skyEl) skyEl.style.background = theme.skyGlow;

    if (greetEl) {
      greetEl.textContent = `${theme.phrase}, ${displayName}`;
      greetEl.style.color = theme.textColor;
    }
    if (labelEl) labelEl.textContent = displayName;
    if (dropNameEl) dropNameEl.textContent = displayName;
    if (emailEl && email) emailEl.textContent = email;
    if (avatarEl && email) avatarEl.src = pickAvatarForEmail(email);
  }

  ACLC.applySimulatedTime = function (mode) {
    ACLC.simulatedTimeMode = mode || 'auto';
    const savedUser = typeof global.sessionStorage !== 'undefined' ? global.sessionStorage.getItem('aclc_registrar_user') : '';
    const savedName = typeof global.sessionStorage !== 'undefined' ? global.sessionStorage.getItem('aclc_registrar_name') : '';
    applyRegistrarIdentity(savedUser || '', savedName || (savedUser ? '' : 'Registrar'));
  };

  function initLoginGate() {
    const gate = document.getElementById('loginGate');
    const form = document.getElementById('loginForm');
    if (!gate || !form) return;
    const authRequired = !ACLC.env || ACLC.env.AUTH_REQUIRED !== false;
    const authedUser = typeof global.sessionStorage !== 'undefined' ? global.sessionStorage.getItem('aclc_registrar_user') : 'registrar@aclc-ormoc.edu.ph';
    const authedName = typeof global.sessionStorage !== 'undefined' ? global.sessionStorage.getItem('aclc_registrar_name') : '';

    if (authedUser) {
      applyRegistrarIdentity(authedUser, authedName);
    } else {
      applyRegistrarIdentity('', 'Registrar');
    }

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

      let resolvedName = '';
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
          resolvedName = (data.user && data.user.user_metadata && data.user.user_metadata.full_name) || '';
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
        // Store a lightweight non-plaintext signature so Danger Zone can verify the admin password
        let h = 2166136261;
        for (let i = 0; i < pass.length; i++) { h ^= pass.charCodeAt(i); h = Math.imul(h, 16777619); }
        global.sessionStorage.setItem('aclc_registrar_pass_sig', (h >>> 0).toString(16));
        if (resolvedName) global.sessionStorage.setItem('aclc_registrar_name', resolvedName);
      }
      applyRegistrarIdentity(user, resolvedName);
      if (ACLC.db && ACLC.db.syncFromSupabase) {
        ACLC.db.syncFromSupabase().catch(() => {});
      }
      ACLC.motion.playLogoLoader('Signing in...', () => {
        gate.classList.add('hidden');
        gate.classList.remove('flex');
        ACLC.motion.showToast(`Signed in as ${formatNameFromEmail(user)}`);
      });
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
      if (topic === 'applications' || topic === 'payments' || topic === 'settings' || topic === 'search' || topic === 'import' || topic === 'calendar' || topic === 'courses' || topic === 'faculty' || topic === 'attendance' || topic === 'grades') {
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

    // Live Cross-Panel Global Search
    const searchInput = document.getElementById('globalSearch');
    const searchDrop = document.getElementById('globalSearchDropdown');

    function renderGlobalSearchDropdown(rawQuery) {
      if (!searchDrop) return;
      const q = String(rawQuery || '').trim().toLowerCase();
      if (!q) {
        searchDrop.classList.add('hidden');
        searchDrop.innerHTML = '';
        return;
      }
      const st = ACLC.store.getState();
      const esc = ACLC.utils.escapeHtml;
      const matches = [];

      (st.students || []).forEach((s) => {
        if (`${s.name} ${s.id} ${s.program} ${s.section} ${s.status}`.toLowerCase().includes(q)) {
          matches.push({ tag: 'Student', title: s.name, sub: `${s.id} · ${s.program} · ${s.section} · ${s.status}`, nav: 'Students', appId: '' });
        }
      });
      (st.applications || []).forEach((a) => {
        if (`${a.name} ${a.id} ${a.program} ${a.status}`.toLowerCase().includes(q)) {
          matches.push({ tag: 'Enrollment', title: a.name, sub: `${a.id} · ${a.program} · ${a.status}`, nav: 'Enrollment', appId: a.id });
        }
      });
      (st.courses || []).forEach((c) => {
        if (`${c.code} ${c.title} ${c.section} ${c.instructor} ${c.room}`.toLowerCase().includes(q)) {
          matches.push({ tag: 'Course', title: `${c.code} — ${c.title}`, sub: `${c.section} · ${c.instructor} · ${c.room}`, nav: 'Courses & Sections', appId: '' });
        }
      });
      (st.faculty || []).forEach((f) => {
        if (`${f.name} ${f.id} ${f.department} ${f.designation}`.toLowerCase().includes(q)) {
          matches.push({ tag: 'Faculty', title: f.name, sub: `${f.id} · ${f.department} · ${f.designation}`, nav: 'Faculty', appId: '' });
        }
      });
      (st.grades || []).forEach((g) => {
        if (`${g.name} ${g.studentId} ${g.course} ${g.remarks}`.toLowerCase().includes(q)) {
          matches.push({ tag: 'Grade', title: `${g.name} (${g.course})`, sub: `${g.studentId} · Final: ${g.final != null ? g.final : '—'} · ${g.remarks}`, nav: 'Grades', appId: '' });
        }
      });
      (st.payments || []).forEach((p) => {
        if (`${p.orNumber} ${p.studentName} ${p.studentId} ${p.type} ${p.examPeriod || ''}`.toLowerCase().includes(q)) {
          matches.push({ tag: 'Payment', title: `${p.orNumber} — ${p.studentName}`, sub: `${p.type} · ${ACLC.utils.formatPeso(p.amount)} · ${p.status}`, nav: 'Payments', appId: '' });
        }
      });

      if (matches.length === 0) {
        searchDrop.innerHTML = '<div class="px-4 py-3 text-[#64748B]">No matching entries across any module.</div>';
      } else {
        searchDrop.innerHTML = matches.slice(0, 15).map((m) => `
          <button type="button" data-gs-nav="${esc(m.nav)}" data-gs-appid="${esc(m.appId)}" class="w-full text-left px-3.5 py-2.5 hover:bg-[#F8FAFC] flex items-start justify-between gap-2 transition-colors cursor-pointer">
            <div class="min-w-0">
              <div class="font-semibold text-[#0A1D42] truncate">${esc(m.title)}</div>
              <div class="text-[11.5px] text-[#64748B] truncate">${esc(m.sub)}</div>
            </div>
            <span class="shrink-0 rounded-[4px] px-2 py-0.5 text-[11px] font-semibold bg-[#EFF6FF] border border-[#BFDBFE] text-[#2563EB]">${esc(m.tag)}</span>
          </button>
        `).join('');

        searchDrop.querySelectorAll('[data-gs-nav]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const targetNav = btn.getAttribute('data-gs-nav');
            const appId = btn.getAttribute('data-gs-appid');
            searchDrop.classList.add('hidden');
            const navBtn = document.querySelector(`.nav-item[data-nav="${targetNav}"]`);
            if (navBtn) navBtn.click();
            if (appId) {
              const app = ACLC.store.getState().applications.find((a) => a.id === appId);
              if (app && ACLC.panels.Overview && typeof ACLC.panels.Overview.openApplicationDrawer === 'function') {
                ACLC.panels.Overview.openApplicationDrawer(app);
              }
            }
          });
        });
      }
      searchDrop.classList.remove('hidden');
    }

    searchInput?.addEventListener('input', (e) => {
      ACLC.store.setSearchQuery(e.target.value);
      renderGlobalSearchDropdown(e.target.value);
    });
    searchInput?.addEventListener('focus', (e) => {
      if (e.target.value.trim()) renderGlobalSearchDropdown(e.target.value);
    });
    searchInput?.addEventListener('click', (e) => e.stopPropagation());
    searchDrop?.addEventListener('click', (e) => e.stopPropagation());
    document.addEventListener('click', () => searchDrop?.classList.add('hidden'));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') searchDrop?.classList.add('hidden'); });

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
      if (notifDropdown && !notifDropdown.classList.contains('hidden') && ACLC.env && ACLC.env.hasGmailApi && ACLC.env.hasGmailApi()) {
        ACLC.api.fetchGmailApplications().catch(() => {});
      }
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

    ['addStudentModal', 'createReportModal', 'confirmDeleteModal'].forEach((modalId) => {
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
      ['addStudentModal', 'createReportModal', 'confirmDeleteModal'].forEach((modalId) => {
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
      const token = typeof global.sessionStorage !== 'undefined' ? global.sessionStorage.getItem('aclc_supabase_token') : '';
      if (token && ACLC.env && ACLC.env.hasSupabaseAuth && ACLC.env.hasSupabaseAuth()) {
        fetch(`${ACLC.env.SUPABASE_URL}/auth/v1/logout`, {
          method: 'POST',
          headers: { apikey: ACLC.env.SUPABASE_ANON_KEY, Authorization: `Bearer ${token}` }
        }).catch(() => {});
      }
      ACLC.motion.playLogoLoader('Signing out...', () => {
        const gate = document.getElementById('loginGate');
        if (typeof global.sessionStorage !== 'undefined') {
          global.sessionStorage.removeItem('aclc_registrar_user');
          global.sessionStorage.removeItem('aclc_registrar_name');
          global.sessionStorage.removeItem('aclc_registrar_pass_sig');
          global.sessionStorage.removeItem('aclc_supabase_token');
        }
        if (gate) {
          gate.classList.remove('hidden');
          gate.classList.add('flex');
        }
        ACLC.motion.showToast('Signed out of Registrar Portal');
      });
    });
  });
})(typeof window !== 'undefined' ? window : globalThis);
