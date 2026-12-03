/**
 * Enrollment Queue Panel
 * Manages incoming student applications with status filtering and quick approval.
 */
(function (global) {
  'use strict';

  const ACLC = (global.ACLC = global.ACLC || {});
  let statusFilter = 'All';
  let sortState = { key: null, step: 0 };

  const STATUS_URGENCY_CYCLES = [
    ['For Review', 'Incomplete', 'Approved'],
    ['Incomplete', 'For Review', 'Approved'],
    ['Approved', 'For Review', 'Incomplete']
  ];

  function applySort(list) {
    if (!sortState.key || sortState.step === 0) return list;
    const copy = list.slice();
    const { key, step } = sortState;
    if (key === 'status' || key === 'action') {
      const order = STATUS_URGENCY_CYCLES[(step - 1) % STATUS_URGENCY_CYCLES.length];
      return copy.sort((a, b) => {
        const ia = order.indexOf(a.status);
        const ib = order.indexOf(b.status);
        return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
      });
    }
    const dir = step === 1 ? 1 : -1;
    return copy.sort((a, b) => {
      if (key === 'date') {
        const ta = new Date(a.date || 0).getTime() || 0;
        const tb = new Date(b.date || 0).getTime() || 0;
        return (tb - ta) * dir;
      }
      return String(a[key] || '').localeCompare(String(b[key] || '')) * dir;
    });
  }

  function sortBadge(key) {
    if (sortState.key !== key || sortState.step === 0) return '';
    if (key === 'status' || key === 'action') {
      const top = STATUS_URGENCY_CYCLES[(sortState.step - 1) % 3][0];
      return ` <span class="text-[11px] font-semibold text-[#2563EB]">(${top})</span>`;
    }
    return sortState.step === 1 ? ' ↑' : ' ↓';
  }

  const badgeMap = {
    'For Review': 'bg-[#EFF6FF] border border-[#BFDBFE] text-[#2563EB]',
    'Approved': 'bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669]',
    'Incomplete': 'bg-[#FFF7ED] border border-[#FED7AA] text-[#EA580C]'
  };

  function render(container) {
    const state = ACLC.store.getState();
    const esc = ACLC.utils.escapeHtml;
    const q = state.searchQuery.trim().toLowerCase();

    const filtered = applySort(state.applications.filter((a) => {
      const matchStatus = statusFilter === 'All' || a.status === statusFilter;
      const matchQ = !q || a.name.toLowerCase().includes(q) || a.id.toLowerCase().includes(q) || a.program.toLowerCase().includes(q);
      return matchStatus && matchQ;
    }));

    container.innerHTML = `
      <div class="space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 class="text-[22px] font-bold text-[#0A1D42] tracking-[-0.015em]">Enrollment Queue</h2>
            <p class="text-[13px] text-[#64748B] tabular-nums">${esc(state.settings.academicYear)} · ${esc(state.settings.semester)}</p>
          </div>
          <div class="flex items-center gap-2.5">
            <button type="button" data-export-sheet="Applications" class="btn-secondary">Export Excel</button>
            <button type="button" id="enrollNewBtn" class="tactile-btn tactile-btn-primary">
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              <span>New Application</span>
            </button>
          </div>
        </div>

        <div class="segmented-tabs" role="tablist" aria-label="Filter by status">
          ${['All', 'For Review', 'Approved', 'Incomplete'].map((st) => `
            <button type="button" role="tab" aria-selected="${statusFilter === st}" data-enroll-filter="${st}" class="segmented-tab ${statusFilter === st ? 'is-active' : ''}">${st}</button>
          `).join('')}
        </div>

        <div class="bg-white rounded-[10px] shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
          ${filtered.length === 0 ? ACLC.utils.emptyCatHtml(
            state.applications.length === 0 ? 'No applications in queue yet.' : 'No applications match the current filter.',
            state.applications.length > 0 ? '<button type="button" id="enrollClearBtn" class="btn-secondary">Show all applications</button>' : ''
          ) : `
            <div class="overflow-x-auto">
              <table class="w-full border-collapse min-w-[660px] text-[13.5px]">
                <thead>
                  <tr class="bg-[#F1F5F9] border-b border-[#CBD5E1] text-[12.5px] font-bold text-[#0A1D42]">
                    <th class="text-left py-2.5 px-4"><button type="button" data-enroll-sort="name" class="hover:text-[#2563EB] cursor-pointer">Applicant${sortBadge('name')}</button></th>
                    <th class="text-left py-2.5 px-4"><button type="button" data-enroll-sort="id" class="hover:text-[#2563EB] cursor-pointer">Student ID${sortBadge('id')}</button></th>
                    <th class="text-left py-2.5 px-4"><button type="button" data-enroll-sort="program" class="hover:text-[#2563EB] cursor-pointer">Program${sortBadge('program')}</button></th>
                    <th class="text-left py-2.5 px-4"><button type="button" data-enroll-sort="date" class="hover:text-[#2563EB] cursor-pointer">Date Applied${sortBadge('date')}</button></th>
                    <th class="text-center py-2.5 px-4"><button type="button" data-enroll-sort="status" class="hover:text-[#2563EB] cursor-pointer">Status${sortBadge('status')}</button></th>
                    <th class="text-right py-2.5 px-4"><button type="button" data-enroll-sort="action" class="hover:text-[#2563EB] cursor-pointer">Action${sortBadge('action')}</button></th>
                  </tr>
                </thead>
                <tbody id="enrollTableBody" class="divide-y divide-[#CBD5E1]/70">
                  ${filtered.map((a, idx) => `
                    <tr data-enroll-app-id="${esc(a.id)}" class="data-table-row cursor-pointer h-[48px] ${idx % 2 === 0 ? 'bg-[#F8FAFC]' : 'bg-[#E2E8F0]'} hover:bg-[#CBD5E1]/70">
                      <td class="py-2.5 px-4 font-semibold text-[#0F172A]">${esc(a.name)}</td>
                      <td class="py-2.5 px-4 tabular-nums text-[#1E293B]">${esc(a.id)}</td>
                      <td class="py-2.5 px-4 text-[#1E293B]">${esc(a.program)}</td>
                      <td class="py-2.5 px-4 tabular-nums text-[#334155]">${esc(a.date)}</td>
                      <td class="py-2.5 px-4 text-center">
                        <span class="inline-block min-w-[86px] rounded-[4px] px-2.5 py-1 text-[12px] font-semibold ${badgeMap[a.status] || badgeMap['For Review']}">${esc(a.status)}</span>
                      </td>
                      <td class="py-2.5 px-4 text-right whitespace-nowrap space-x-3">
                        ${a.status !== 'Approved'
                          ? `<button type="button" data-approve-id="${esc(a.id)}" class="text-[12.5px] font-semibold text-[#2563EB] hover:underline">Approve</button>`
                          : `<span class="text-[12px] text-[#64748B]">Cleared</span>`}
                        <button type="button" data-delete-app="${esc(a.id)}" class="text-[12.5px] font-semibold text-[#DC2626] hover:underline">Delete</button>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `}
        </div>
      </div>
    `;

    container.querySelector('#enrollNewBtn')?.addEventListener('click', () => ACLC.motion.openModal('addStudentModal'));
    container.querySelector('#enrollClearBtn')?.addEventListener('click', () => {
      statusFilter = 'All';
      render(container);
    });

    container.querySelectorAll('tr[data-enroll-app-id]').forEach((row) => {
      row.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        const appId = row.getAttribute('data-enroll-app-id');
        const app = ACLC.store.getState().applications.find((a) => a.id === appId);
        if (app && ACLC.panels.Overview && typeof ACLC.panels.Overview.openApplicationDrawer === 'function') {
          ACLC.panels.Overview.openApplicationDrawer(app);
        }
      });
    });

    container.querySelectorAll('[data-enroll-sort]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-enroll-sort');
        const maxSteps = (key === 'status' || key === 'action') ? 3 : 2;
        if (sortState.key === key) {
          sortState.step = (sortState.step + 1) % (maxSteps + 1);
          if (sortState.step === 0) sortState.key = null;
        } else {
          sortState = { key, step: 1 };
        }
        render(container);
      });
    });

    container.querySelectorAll('[data-enroll-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        statusFilter = btn.getAttribute('data-enroll-filter');
        render(container);
      });
    });

    container.querySelectorAll('[data-approve-id]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-approve-id');
        await ACLC.api.setApplicationStatus(id, 'Approved');
        ACLC.motion.showToast(`Application ${id} approved`);
        render(container);
      });
    });

    container.querySelectorAll('[data-delete-app]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-delete-app');
        const app = ACLC.store.getState().applications.find((a) => a.id === id);
        const label = app ? `${app.name} (${app.id})` : id;
        ACLC.motion.confirmDelete(`Are you sure you want to delete application ${label}?`, () => {
          if (ACLC.store.deleteApplication(id)) {
            ACLC.motion.showToast(`Deleted application ${id}`);
            render(container);
          }
        });
      });
    });

    ACLC.motion.animateRows(container.querySelector('#enrollTableBody'));
  }

  ACLC.panels = ACLC.panels || {};
  ACLC.panels.Enrollment = { render };
})(typeof window !== 'undefined' ? window : globalThis);
