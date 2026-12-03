/**
 * Overview Panel
 * Preserves the exact ACLC Ormoc dashboard layout with GSAP motion & drawer inspection.
 */
(function (global) {
  'use strict';

  const ACLC = (global.ACLC = global.ACLC || {});

  const statusBadgeMap = {
    'For Review': 'bg-[#EFF6FF] border border-[#BFDBFE] text-[#2563EB]',
    'Approved': 'bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669]',
    'Incomplete': 'bg-[#FFF7ED] border border-[#FED7AA] text-[#EA580C]'
  };

  function renderKpis() {
    const { kpis } = ACLC.store.getState();
    const elTotal = document.getElementById('kpiTotalStudents');
    const elEnrolled = document.getElementById('kpiEnrolledStudents');
    const elPending = document.getElementById('kpiPendingApps');
    const elBalance = document.getElementById('kpiOutstandingBalance');

    if (elTotal) elTotal.textContent = kpis.totalStudents.toLocaleString();
    if (elEnrolled) elEnrolled.textContent = kpis.enrolledThisSemester.toLocaleString();
    if (elPending) elPending.textContent = kpis.pendingApplications.toLocaleString();
    if (elBalance) elBalance.textContent = ACLC.utils.formatPeso(kpis.outstandingBalance);

    const subTotal = document.getElementById('kpiTotalSub');
    const subEnrolled = document.getElementById('kpiEnrolledSub');
    const subPending = document.getElementById('kpiPendingSub');
    const subBalance = document.getElementById('kpiBalanceSub');

    if (subTotal) subTotal.textContent = kpis.totalStudents > 0 ? 'Active student directory' : '— No records yet';
    if (subEnrolled) subEnrolled.textContent = kpis.enrolledThisSemester > 0 ? 'Cleared & enrolled' : '— No records yet';
    if (subPending) {
      subPending.innerHTML = kpis.pendingApplications > 0
        ? '<span class="text-[#DC2626] font-semibold">↓ Awaiting review</span>'
        : '— No records yet';
    }
    if (subBalance) {
      subBalance.innerHTML = kpis.outstandingBalance > 0
        ? '<span class="text-[#DC2626] font-semibold">↓ Pending cashier</span>'
        : '— No records yet';
    }
  }

  function renderApplications() {
    const state = ACLC.store.getState();
    const tbody = document.getElementById('applicationsTableBody');
    const empty = document.getElementById('emptyAppsState');
    if (!tbody || !empty) return;

    const q = state.searchQuery.trim().toLowerCase();
    const filtered = state.applications.filter((a) =>
      a.name.toLowerCase().includes(q) ||
      a.id.toLowerCase().includes(q) ||
      a.program.toLowerCase().includes(q) ||
      a.status.toLowerCase().includes(q)
    );

    if (filtered.length === 0) {
      tbody.innerHTML = '';
      const msg = state.applications.length === 0
        ? 'No applications recorded yet. Add a student or import an Excel sheet.'
        : 'No applications match your search query.';
      empty.innerHTML = ACLC.utils.emptyCatHtml(msg);
      empty.classList.remove('hidden');
      return;
    }

    empty.classList.add('hidden');
    const esc = ACLC.utils.escapeHtml;
    tbody.innerHTML = filtered.map((app, idx) => `
      <tr data-app-id="${esc(app.id)}" class="data-table-row cursor-pointer h-[46px] ${idx % 2 === 0 ? 'bg-[#F8FAFC]' : 'bg-[#E2E8F0]'} hover:bg-[#CBD5E1]/70">
        <td class="py-[10px] px-3.5 font-semibold text-[#0F172A] whitespace-nowrap">${esc(app.name)}</td>
        <td class="py-[10px] px-3.5 font-medium text-[#1E293B] whitespace-nowrap tabular-nums">${esc(app.id)}</td>
        <td class="py-[10px] px-3.5 font-medium text-[#1E293B] whitespace-nowrap">${esc(app.program)}</td>
        <td class="py-[10px] px-3.5 font-medium text-[#1E293B] whitespace-nowrap tabular-nums">${esc(app.date)}</td>
        <td class="py-[10px] px-3.5 text-center whitespace-nowrap">
          <span class="inline-block min-w-[86px] text-center rounded-[4px] px-[10px] py-[4px] text-[12px] font-semibold leading-tight ${statusBadgeMap[app.status] || statusBadgeMap['For Review']}">
            ${esc(app.status)}
          </span>
        </td>
      </tr>
    `).join('');

    tbody.querySelectorAll('tr[data-app-id]').forEach((row) => {
      row.addEventListener('click', () => {
        const id = row.getAttribute('data-app-id');
        const app = ACLC.store.getState().applications.find((a) => a.id === id);
        if (!app) return;
        openApplicationDrawer(app);
      });
    });

    ACLC.motion.animateRows(tbody);
  }

  function openApplicationDrawer(app) {
    const esc = ACLC.utils.escapeHtml;
    const html = `
      <div class="space-y-5 text-[13.5px]">
        <div class="pb-4 border-b border-[#E2E8F0]">
          <div class="text-[11.5px] font-medium text-[#64748B] uppercase tracking-wider">Applicant</div>
          <div class="text-[18px] font-bold text-[#0A1D42] mt-1">${esc(app.name)}</div>
          <div class="text-[13px] text-[#475569] tabular-nums mt-0.5">${esc(app.id)} · ${esc(app.program)}</div>
        </div>

        <div class="grid grid-cols-2 gap-4">
          <div>
            <div class="text-[12px] text-[#64748B]">Date Applied</div>
            <div class="font-semibold text-[#0F172A] tabular-nums mt-0.5">${esc(app.date)}</div>
          </div>
          <div>
            <div class="text-[12px] text-[#64748B]">Current Status</div>
            <div class="mt-1">
              <span class="inline-block rounded-[4px] px-2.5 py-1 text-[12px] font-semibold ${statusBadgeMap[app.status] || statusBadgeMap['For Review']}">${esc(app.status)}</span>
            </div>
          </div>
        </div>

        ${app.emailFrom || app.notes ? `
          <div class="pt-3 border-t border-[#E2E8F0] space-y-2">
            <div class="text-[12px] font-bold uppercase tracking-wider text-[#475569]">Applicant Message</div>
            ${app.emailFrom ? `<div class="text-[12px] text-[#64748B]">From: <span class="text-[#0F172A] font-medium">${esc(app.emailFrom)}</span></div>` : ''}
            ${app.notes ? `<div class="bg-[#F8FAFC] border border-[#E2E8F0] rounded-[6px] p-3 text-[13px] text-[#1E293B] whitespace-pre-wrap leading-relaxed">${esc(app.notes)}</div>` : ''}
          </div>
        ` : ''}

        <div class="pt-4 border-t border-[#E2E8F0] space-y-2.5">
          <div class="text-[12.5px] font-semibold text-[#0A1D42]">Update Application Status</div>
          <div class="flex flex-wrap gap-2">
            <button type="button" data-drawer-status="Approved" class="tactile-btn tactile-btn-primary">Approve</button>
            <button type="button" data-drawer-status="For Review" class="btn-secondary">Mark For Review</button>
            <button type="button" data-drawer-status="Incomplete" class="btn-secondary">Mark Incomplete</button>
          </div>
        </div>
      </div>
    `;
    ACLC.motion.openDrawer('Application Details', html);

    document.querySelectorAll('[data-drawer-status]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const nextStatus = btn.getAttribute('data-drawer-status');
        await ACLC.api.setApplicationStatus(app.id, nextStatus);
        ACLC.motion.closeDrawer();
        ACLC.motion.showToast(`${app.name} marked as ${nextStatus}`);
      });
    });
  }

  function renderBarChart(datasetKey) {
    const state = ACLC.store.getState();
    const key = datasetKey || state.selectedYearChart || '2025-2026';
    const data = state.enrollmentDatasets[key] || state.enrollmentDatasets['2025-2026'] || Object.values(state.enrollmentDatasets)[0] || [];
    const container = document.getElementById('barsContainer');
    const tooltip = document.getElementById('barTooltip');
    const wrapper = document.getElementById('barChartWrapper');
    if (!container || !tooltip || !wrapper) return;

    const peak = Math.max(0, ...data.map((item) => item.e + item.w));
    const maxVal = peak > 0 ? Math.max(5, Math.ceil((peak * 1.25) / 5) * 5) : 2500;
    const yAxis = document.getElementById('chartYAxis');
    if (yAxis) {
      const fmt = (v) => (v >= 1000 ? `${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}K` : String(v));
      yAxis.innerHTML = [1, 0.8, 0.6, 0.4, 0.2, 0]
        .map((r) => `<span>${fmt(Math.round(maxVal * r))}</span>`)
        .join('');
    }
    container.innerHTML = '';

    data.forEach((item) => {
      const enrolledPct = Math.min(100, (item.e / maxVal) * 100);
      const withdrawnPct = Math.min(100 - enrolledPct, (item.w / maxVal) * 100);

      const col = document.createElement('div');
      col.className = 'relative flex flex-col items-center justify-end h-full flex-1 group cursor-pointer';

      col.innerHTML = `
        <div class="chart-bar-stack w-[13px] sm:w-[15px] h-full flex flex-col justify-end items-center">
          <div class="w-full bg-[#C82333] rounded-t-[2px] transition-opacity duration-200 group-hover:opacity-90" style="height: ${withdrawnPct.toFixed(2)}%;"></div>
          <div class="w-full bg-[#0A1D4D] transition-opacity duration-200 group-hover:opacity-90" style="height: ${enrolledPct.toFixed(2)}%;"></div>
        </div>
        <span class="absolute -bottom-[20px] text-[10.5px] text-[#64748B] select-none tabular-nums">${item.m}</span>
      `;

      const showTooltip = () => {
        document.getElementById('btMonth').textContent = item.m;
        document.getElementById('btEnrolled').textContent = item.e.toLocaleString();
        document.getElementById('btWithdrawn').textContent = item.w.toLocaleString();
        document.getElementById('btTotal').textContent = (item.e + item.w).toLocaleString();

        const wrapRect = wrapper.getBoundingClientRect();
        const colRect = col.getBoundingClientRect();
        const leftPos = colRect.left - wrapRect.left + colRect.width / 2;

        tooltip.classList.remove('hidden');
        tooltip.style.left = leftPos > wrapRect.width * 0.7 ? `${Math.max(8, leftPos - 142)}px` : `${leftPos + 10}px`;
        tooltip.style.top = '12px';
      };

      col.addEventListener('mouseenter', showTooltip);
      col.addEventListener('click', showTooltip);
      container.appendChild(col);
    });

    const emptyChart = document.getElementById('emptyChartState');
    const hasAnyChartData = data.some((item) => item.e > 0 || item.w > 0);
    if (emptyChart) {
      if (!hasAnyChartData) {
        emptyChart.innerHTML = ACLC.utils.emptyCatHtml('No enrollment chart data yet.');
        emptyChart.classList.remove('hidden');
      } else {
        emptyChart.innerHTML = '';
        emptyChart.classList.add('hidden');
      }
    }

    wrapper.onmouseleave = () => tooltip.classList.add('hidden');
    ACLC.motion.animateBars(container);
  }

  function renderCalendar() {
    const listEl = document.getElementById('academicCalendarList');
    if (!listEl) return;
    const { calendar } = ACLC.store.getState();
    const esc = ACLC.utils.escapeHtml;

    if (!calendar || calendar.length === 0) {
      listEl.innerHTML = ACLC.utils.emptyCatHtml('No academic dates yet. Import via Excel to add events.');
      return;
    }

    listEl.innerHTML = calendar.slice(0, 5).map((ev) => `
      <div class="flex items-center gap-[12px]">
        <div class="w-[36px] text-center shrink-0 leading-tight">
          <div class="text-[9.5px] font-semibold uppercase text-[#475569]">${esc(ev.month)}</div>
          <div class="text-[17px] font-bold text-[#C82333]">${esc(ev.day)}</div>
        </div>
        <div class="w-[1px] h-[30px] bg-[#2563EB] shrink-0"></div>
        <div class="min-w-0">
          <div class="text-[12.5px] font-bold text-[#0A1D42] leading-snug">${esc(ev.title)}</div>
          <div class="text-[11px] text-[#64748B]">${esc(ev.range)}</div>
        </div>
      </div>
    `).join('');
  }

  ACLC.panels = ACLC.panels || {};
  ACLC.panels.Overview = {
    render: function () {
      renderKpis();
      renderApplications();
      renderCalendar();
    },
    renderChart: renderBarChart,
    openApplicationDrawer
  };
})(typeof window !== 'undefined' ? window : globalThis);
