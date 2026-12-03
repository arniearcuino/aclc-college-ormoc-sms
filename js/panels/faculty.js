/**
 * Faculty Directory Panel
 */
(function (global) {
  'use strict';

  const ACLC = (global.ACLC = global.ACLC || {});
  let sortState = { key: null, step: 0 };

  function render(container) {
    const state = ACLC.store.getState();
    const esc = ACLC.utils.escapeHtml;
    const q = state.searchQuery.trim().toLowerCase();

    const filtered = ACLC.utils.sortByState(state.faculty.filter((f) =>
      !q || f.name.toLowerCase().includes(q) || f.department.toLowerCase().includes(q) || f.designation.toLowerCase().includes(q)
    ), sortState, ['loadUnits']);

    container.innerHTML = `
      <div class="space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 class="text-[22px] font-bold text-[#0A1D42] tracking-[-0.015em]">Faculty Directory</h2>
            <p class="text-[13px] text-[#64748B] tabular-nums">${filtered.length} faculty members</p>
          </div>
          <div class="flex items-center gap-2.5">
            <button type="button" data-export-sheet="Faculty" class="btn-secondary">Export Excel</button>
            <button type="button" id="openAddFacultyBtn" class="tactile-btn tactile-btn-primary">
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              <span>Add Faculty</span>
            </button>
          </div>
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
                    <th class="text-left py-2.5 px-4"><button type="button" data-fac-sort="name" class="hover:text-[#2563EB] cursor-pointer">Instructor${ACLC.utils.sortArrow(sortState, 'name')}</button></th>
                    <th class="text-left py-2.5 px-4"><button type="button" data-fac-sort="department" class="hover:text-[#2563EB] cursor-pointer">Department${ACLC.utils.sortArrow(sortState, 'department')}</button></th>
                    <th class="text-left py-2.5 px-4"><button type="button" data-fac-sort="designation" class="hover:text-[#2563EB] cursor-pointer">Designation${ACLC.utils.sortArrow(sortState, 'designation')}</button></th>
                    <th class="text-right py-2.5 px-4"><button type="button" data-fac-sort="loadUnits" class="hover:text-[#2563EB] cursor-pointer">Teaching Load${ACLC.utils.sortArrow(sortState, 'loadUnits')}</button></th>
                    <th class="text-center py-2.5 px-4"><button type="button" data-fac-sort="status" class="hover:text-[#2563EB] cursor-pointer">Status${ACLC.utils.sortArrow(sortState, 'status')}</button></th>
                  </tr>
                </thead>
                <tbody id="facultyTableBody" class="divide-y divide-[#CBD5E1]/70">
                  ${filtered.map((f, idx) => `
                    <tr class="data-table-row h-[46px] ${idx % 2 === 0 ? 'bg-[#F8FAFC]' : 'bg-[#E2E8F0]'} hover:bg-[#CBD5E1]/50">
                      <td class="py-2.5 px-4 font-semibold text-[#0F172A]">
                        <button type="button" data-fac-id="${esc(f.id)}" data-fac-field="name" class="text-left hover:text-[#2563EB] hover:underline cursor-pointer">${esc(f.name)}</button>
                      </td>
                      <td class="py-2.5 px-4 text-[#1E293B]">
                        <button type="button" data-fac-id="${esc(f.id)}" data-fac-field="department" class="text-left hover:text-[#2563EB] hover:underline cursor-pointer">${esc(f.department)}</button>
                      </td>
                      <td class="py-2.5 px-4 text-[#334155]">
                        <button type="button" data-fac-id="${esc(f.id)}" data-fac-field="designation" class="text-left hover:text-[#2563EB] hover:underline cursor-pointer">${esc(f.designation)}</button>
                      </td>
                      <td class="py-2.5 px-4 text-right tabular-nums font-medium text-[#0A1D42]">
                        <button type="button" data-fac-id="${esc(f.id)}" data-fac-field="loadUnits" class="hover:text-[#2563EB] hover:underline cursor-pointer">${f.loadUnits} units</button>
                      </td>
                      <td class="py-2.5 px-4 text-center">
                        <button type="button" data-fac-id="${esc(f.id)}" data-fac-field="status" class="cursor-pointer inline-block min-w-[78px] rounded-[4px] px-2.5 py-1 text-[12px] font-semibold ${f.status === 'Active' ? 'bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669]' : 'bg-[#FFF7ED] border border-[#FED7AA] text-[#EA580C]'}">${esc(f.status)}</button>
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

    container.querySelectorAll('[data-fac-sort]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sortState = ACLC.utils.nextSortState(sortState, btn.getAttribute('data-fac-sort'));
        render(container);
      });
    });

    container.querySelector('#facultyClearBtn')?.addEventListener('click', () => {
      ACLC.store.setSearchQuery('');
      const gs = document.getElementById('globalSearch');
      if (gs) gs.value = '';
      render(container);
    });

    container.querySelector('#openAddFacultyBtn')?.addEventListener('click', () => {
      ACLC.motion.openDrawer('Add Faculty Member', `
        <form id="addFacultyForm" class="space-y-3.5 text-[13px]">
          <div class="grid grid-cols-2 gap-3">
            <div><label class="block text-[12px] font-medium text-[#334155] mb-1">Faculty ID</label><input id="newFacId" type="text" required placeholder="FAC-006" class="w-full border border-[#CBD5E1] rounded-[6px] px-3 py-1.5 uppercase" /></div>
            <div><label class="block text-[12px] font-medium text-[#334155] mb-1">Status</label><select id="newFacStatus" class="w-full border border-[#CBD5E1] rounded-[6px] px-3 py-1.5 bg-white"><option value="Active">Active</option><option value="On Leave">On Leave</option></select></div>
          </div>
          <div><label class="block text-[12px] font-medium text-[#334155] mb-1">Full Name</label><input id="newFacName" type="text" required placeholder="Prof. Juan Dela Cruz" class="w-full border border-[#CBD5E1] rounded-[6px] px-3 py-1.5" /></div>
          <div class="grid grid-cols-2 gap-3">
            <div><label class="block text-[12px] font-medium text-[#334155] mb-1">Department</label><input id="newFacDept" type="text" required placeholder="CCS / BSIT" class="w-full border border-[#CBD5E1] rounded-[6px] px-3 py-1.5" /></div>
            <div><label class="block text-[12px] font-medium text-[#334155] mb-1">Designation</label><input id="newFacDesig" type="text" required placeholder="Instructor I" class="w-full border border-[#CBD5E1] rounded-[6px] px-3 py-1.5" /></div>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div><label class="block text-[12px] font-medium text-[#334155] mb-1">Teaching Load (Units)</label><input id="newFacUnits" type="number" min="0" max="40" value="18" class="w-full border border-[#CBD5E1] rounded-[6px] px-3 py-1.5 tabular-nums" /></div>
            <div><label class="block text-[12px] font-medium text-[#334155] mb-1">Email</label><input id="newFacEmail" type="email" required placeholder="j.delacruz@aclc-ormoc.edu.ph" class="w-full border border-[#CBD5E1] rounded-[6px] px-3 py-1.5" /></div>
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" id="cancelAddFac" class="btn-secondary">Cancel</button>
            <button type="submit" class="tactile-btn tactile-btn-primary">Add Faculty</button>
          </div>
        </form>
      `);
      document.getElementById('cancelAddFac')?.addEventListener('click', () => ACLC.motion.closeDrawer());
      document.getElementById('addFacultyForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const created = ACLC.store.addFaculty({
          id: document.getElementById('newFacId').value,
          name: document.getElementById('newFacName').value,
          department: document.getElementById('newFacDept').value,
          designation: document.getElementById('newFacDesig').value,
          loadUnits: document.getElementById('newFacUnits').value,
          email: document.getElementById('newFacEmail').value,
          status: document.getElementById('newFacStatus').value
        });
        if (!created) {
          ACLC.motion.showToast('Faculty ID already exists or is invalid');
          return;
        }
        ACLC.motion.closeDrawer();
        ACLC.motion.showToast(`Added ${created.name}`);
      });
    });

    const fieldLabels = {
      name: 'Instructor Name',
      department: 'Department',
      designation: 'Designation',
      loadUnits: 'Teaching Load (Units)',
      status: 'Status'
    };

    container.querySelectorAll('[data-fac-field]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const fid = btn.getAttribute('data-fac-id');
        const field = btn.getAttribute('data-fac-field');
        const fac = ACLC.store.getState().faculty.find((x) => x.id === fid);
        if (!fac) return;

        let inputHtml = '';
        if (field === 'status') {
          inputHtml = `
            <select id="editFacSingleInput" class="w-full border border-[#CBD5E1] rounded-[6px] px-3 py-2 bg-white text-[#0F172A]">
              <option value="Active" ${fac.status === 'Active' ? 'selected' : ''}>Active</option>
              <option value="On Leave" ${fac.status === 'On Leave' ? 'selected' : ''}>On Leave</option>
            </select>
          `;
        } else if (field === 'loadUnits') {
          inputHtml = `<input id="editFacSingleInput" type="number" min="0" max="40" required value="${fac.loadUnits}" class="w-full border border-[#CBD5E1] rounded-[6px] px-3 py-2 tabular-nums text-[#0F172A]" />`;
        } else {
          inputHtml = `<input id="editFacSingleInput" type="text" required value="${esc(fac[field] || '')}" class="w-full border border-[#CBD5E1] rounded-[6px] px-3 py-2 text-[#0F172A]" />`;
        }

        ACLC.motion.openDrawer(`Edit ${fieldLabels[field] || field}`, `
          <form id="editFacFieldForm" class="space-y-4 text-[13.5px]">
            <div class="pb-3 border-b border-[#E2E8F0]">
              <div class="text-[17px] font-bold text-[#0A1D42]">${esc(fac.name)}</div>
              <div class="text-[12.5px] text-[#64748B] tabular-nums">${esc(fac.id)} · ${esc(fac.email)}</div>
            </div>
            <div>
              <label for="editFacSingleInput" class="block text-[12.5px] font-medium text-[#334155] mb-1">${esc(fieldLabels[field] || field)}</label>
              ${inputHtml}
            </div>
            <div class="flex items-center justify-between pt-2">
              <button type="button" id="deleteFacultyBtn" class="text-[12.5px] font-semibold text-[#DC2626] hover:underline">Delete Faculty</button>
              <div class="flex gap-2">
                <button type="button" id="cancelEditFacField" class="btn-secondary">Cancel</button>
                <button type="submit" id="saveFacFieldBtn" class="btn-secondary opacity-60 cursor-default">Save Changes</button>
              </div>
            </div>
          </form>
        `);

        document.getElementById('editFacSingleInput')?.focus();
        document.getElementById('cancelEditFacField')?.addEventListener('click', () => ACLC.motion.closeDrawer());
        const editFacForm = document.getElementById('editFacFieldForm');
        const saveFacBtn = document.getElementById('saveFacFieldBtn');
        const dirtyFacCtl = ACLC.utils.bindDirtySave(editFacForm, saveFacBtn);
        editFacForm?.addEventListener('submit', (e) => {
          e.preventDefault();
          const raw = document.getElementById('editFacSingleInput').value;
          const val = field === 'loadUnits' ? Math.max(0, Number(raw) || 0) : raw.trim();
          ACLC.store.updateFaculty(fac.id, { [field]: val });
          dirtyFacCtl.reset();
          ACLC.motion.closeDrawer();
          ACLC.motion.showToast(`Updated ${fieldLabels[field] || field} for ${fac.id}`);
        });
        document.getElementById('deleteFacultyBtn')?.addEventListener('click', () => {
          ACLC.motion.confirmDelete(`Are you sure you want to delete faculty member ${fac.name}?`, () => {
            ACLC.store.deleteFaculty(fac.id);
            ACLC.motion.closeDrawer();
            ACLC.motion.showToast(`Deleted ${fac.name}`);
          });
        });
      });
    });

    ACLC.motion.animateRows(container.querySelector('#facultyTableBody'));
  }

  ACLC.panels = ACLC.panels || {};
  ACLC.panels.Faculty = { render };
})(typeof window !== 'undefined' ? window : globalThis);
