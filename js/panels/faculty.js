/**
 * Faculty Directory Panel
 */
(function (global) {
  'use strict';

  const ACLC = (global.ACLC = global.ACLC || {});

  function render(container) {
    const state = ACLC.store.getState();
    const esc = ACLC.utils.escapeHtml;
    const q = state.searchQuery.trim().toLowerCase();

    const filtered = state.faculty.filter((f) =>
      !q || f.name.toLowerCase().includes(q) || f.department.toLowerCase().includes(q) || f.designation.toLowerCase().includes(q)
    );

    container.innerHTML = `
      <div class="space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 class="text-[22px] font-bold text-[#0A1D42] tracking-[-0.015em]">Faculty Directory</h2>
            <p class="text-[13px] text-[#64748B] tabular-nums">${filtered.length} faculty members</p>
          </div>
          <button type="button" data-export-sheet="Faculty" class="btn-secondary">Export Excel</button>
        </div>

        <div class="bg-white rounded-[10px] shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
          ${filtered.length === 0 ? ACLC.utils.emptyCatHtml(
            state.faculty.length === 0 ? 'No faculty members recorded yet.' : 'No faculty members match your search.',
            state.faculty.length > 0 ? '<button type="button" id="facultyClearBtn" class="btn-secondary">Clear search</button>' : ''
          ) : `
            <div class="overflow-x-auto">
              <table class="w-full border-collapse min-w-[620px] text-[13.5px]">
                <thead>
                  <tr class="bg-[#F1F5F9] border-b border-[#CBD5E1] text-[12.5px] font-bold text-[#0A1D42]">
                    <th class="text-left py-2.5 px-4">Instructor</th>
                    <th class="text-left py-2.5 px-4">Department</th>
                    <th class="text-left py-2.5 px-4">Designation</th>
                    <th class="text-right py-2.5 px-4">Teaching Load</th>
                    <th class="text-center py-2.5 px-4">Status</th>
                  </tr>
                </thead>
                <tbody id="facultyTableBody" class="divide-y divide-[#CBD5E1]/70">
                  ${filtered.map((f, idx) => `
                    <tr data-fac-id="${esc(f.id)}" class="data-table-row cursor-pointer h-[46px] ${idx % 2 === 0 ? 'bg-[#F8FAFC]' : 'bg-[#E2E8F0]'} hover:bg-[#CBD5E1]/70">
                      <td class="py-2.5 px-4 font-semibold text-[#0F172A]">${esc(f.name)}</td>
                      <td class="py-2.5 px-4 text-[#1E293B]">${esc(f.department)}</td>
                      <td class="py-2.5 px-4 text-[#334155]">${esc(f.designation)}</td>
                      <td class="py-2.5 px-4 text-right tabular-nums font-medium text-[#0A1D42]">${f.loadUnits} units</td>
                      <td class="py-2.5 px-4 text-center">
                        <span class="inline-block min-w-[78px] rounded-[4px] px-2.5 py-1 text-[12px] font-semibold ${f.status === 'Active' ? 'bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669]' : 'bg-[#FFF7ED] border border-[#FED7AA] text-[#EA580C]'}">${esc(f.status)}</span>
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

    container.querySelector('#facultyClearBtn')?.addEventListener('click', () => {
      ACLC.store.setSearchQuery('');
      const gs = document.getElementById('globalSearch');
      if (gs) gs.value = '';
      render(container);
    });

    container.querySelectorAll('tr[data-fac-id]').forEach((row) => {
      row.addEventListener('click', () => {
        const fid = row.getAttribute('data-fac-id');
        const fac = ACLC.store.getState().faculty.find((x) => x.id === fid);
        if (!fac) return;
        ACLC.motion.openDrawer('Faculty Profile', `
          <div class="space-y-4 text-[13.5px]">
            <div class="pb-3 border-b border-[#E2E8F0]">
              <div class="text-[18px] font-bold text-[#0A1D42]">${esc(fac.name)}</div>
              <div class="text-[13px] text-[#64748B]">${esc(fac.designation)} · ${esc(fac.department)}</div>
            </div>
            <div class="grid grid-cols-2 gap-4">
              <div><div class="text-[12px] text-[#64748B]">Faculty ID</div><div class="font-semibold tabular-nums">${esc(fac.id)}</div></div>
              <div><div class="text-[12px] text-[#64748B]">Teaching Load</div><div class="font-semibold tabular-nums">${fac.loadUnits} units</div></div>
            </div>
            <div><div class="text-[12px] text-[#64748B]">Email</div><div class="font-medium text-[#2563EB]">${esc(fac.email)}</div></div>
            <div class="pt-3 border-t border-[#E2E8F0] flex justify-end">
              <button type="button" id="deleteFacultyBtn" class="text-[12.5px] font-semibold text-[#DC2626] hover:underline">Delete Faculty</button>
            </div>
          </div>
        `);
        document.getElementById('deleteFacultyBtn')?.addEventListener('click', () => {
          ACLC.store.deleteFaculty(fac.id);
          ACLC.motion.closeDrawer();
          ACLC.motion.showToast(`Deleted ${fac.name}`);
        });
      });
    });

    ACLC.motion.animateRows(container.querySelector('#facultyTableBody'));
  }

  ACLC.panels = ACLC.panels || {};
  ACLC.panels.Faculty = { render };
})(typeof window !== 'undefined' ? window : globalThis);
