/**
 * Enrollment Queue Panel
 * Manages incoming student applications with status filtering and quick approval.
 */
(function (global) {
  'use strict';

  const ACLC = (global.ACLC = global.ACLC || {});
  let statusFilter = 'All';

  const badgeMap = {
    'For Review': 'bg-[#EFF6FF] border border-[#BFDBFE] text-[#2563EB]',
    'Approved': 'bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669]',
    'Incomplete': 'bg-[#FFF7ED] border border-[#FED7AA] text-[#EA580C]'
  };

  function render(container) {
    const state = ACLC.store.getState();
    const esc = ACLC.utils.escapeHtml;
    const q = state.searchQuery.trim().toLowerCase();

    const filtered = state.applications.filter((a) => {
      const matchStatus = statusFilter === 'All' || a.status === statusFilter;
      const matchQ = !q || a.name.toLowerCase().includes(q) || a.id.toLowerCase().includes(q) || a.program.toLowerCase().includes(q);
      return matchStatus && matchQ;
    });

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
                    <th class="text-left py-2.5 px-4">Applicant</th>
                    <th class="text-left py-2.5 px-4">Student ID</th>
                    <th class="text-left py-2.5 px-4">Program</th>
                    <th class="text-left py-2.5 px-4">Date Applied</th>
                    <th class="text-center py-2.5 px-4">Status</th>
                    <th class="text-right py-2.5 px-4">Action</th>
                  </tr>
                </thead>
                <tbody id="enrollTableBody" class="divide-y divide-[#CBD5E1]/70">
                  ${filtered.map((a, idx) => `
                    <tr class="data-table-row h-[48px] ${idx % 2 === 0 ? 'bg-[#F8FAFC]' : 'bg-[#E2E8F0]'} hover:bg-[#CBD5E1]/70">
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
        if (ACLC.store.deleteApplication(id)) {
          ACLC.motion.showToast(`Deleted application ${id}`);
          render(container);
        }
      });
    });

    ACLC.motion.animateRows(container.querySelector('#enrollTableBody'));
  }

  ACLC.panels = ACLC.panels || {};
  ACLC.panels.Enrollment = { render };
})(typeof window !== 'undefined' ? window : globalThis);
