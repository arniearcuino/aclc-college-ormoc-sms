/**
 * Students Directory Panel
 * Anti-AI Slop: 1 primary CTA, segmented program filter, tabular-nums, slide-over detail drawer.
 */
(function (global) {
  'use strict';

  const ACLC = (global.ACLC = global.ACLC || {});
  let activeProgram = 'All';
  let sortState = { key: null, step: 0 };

  const statusStyles = {
    'Enrolled': 'bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669]',
    'Pending': 'bg-[#EFF6FF] border border-[#BFDBFE] text-[#2563EB]',
    'For Review': 'bg-[#EFF6FF] border border-[#BFDBFE] text-[#2563EB]',
    'Incomplete': 'bg-[#FFF7ED] border border-[#FED7AA] text-[#EA580C]',
    'Withdrawn': 'bg-[#F1F5F9] border border-[#CBD5E1] text-[#475569]'
  };

  function render(container) {
    const state = ACLC.store.getState();
    const esc = ACLC.utils.escapeHtml;
    const q = state.searchQuery.trim().toLowerCase();

    const filtered = ACLC.utils.sortByState(state.students.filter((s) => {
      const matchProg = activeProgram === 'All' || s.program === activeProgram;
      const matchQuery = !q || s.name.toLowerCase().includes(q) || s.id.toLowerCase().includes(q) || s.section.toLowerCase().includes(q);
      return matchProg && matchQuery;
    }), sortState);

    container.innerHTML = `
      <div class="space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 class="text-[22px] font-bold text-[#0A1D42] tracking-[-0.015em]">Students Directory</h2>
            <p class="text-[13px] text-[#64748B] tabular-nums">${filtered.length} student records</p>
          </div>
          <button type="button" data-export-sheet="Students" class="btn-secondary">Export Excel</button>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="segmented-tabs" role="tablist" aria-label="Filter by program">
            ${['All', ...(state.settings.programs || ['BSIT', 'BSBA', 'BSED'])].map((prog) => `
              <button type="button" role="tab" aria-selected="${activeProgram === prog}" data-prog-filter="${esc(prog)}" class="segmented-tab ${activeProgram === prog ? 'is-active' : ''}">${esc(prog)}</button>
            `).join('')}
          </div>
        </div>

        <div class="bg-white rounded-[10px] shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
          ${filtered.length === 0 ? ACLC.utils.emptyCatHtml(
            state.students.length === 0 ? 'No students recorded yet.' : 'No students match the current filter.',
            state.students.length > 0 ? '<button type="button" id="studentsClearFilter" class="btn-secondary">Clear filters</button>' : ''
          ) : `
            <div class="overflow-x-auto">
              <table class="w-full border-collapse min-w-[640px] text-[13.5px]">
                <thead>
                  <tr class="bg-[#F1F5F9] border-b border-[#CBD5E1] text-[12.5px] font-bold text-[#0A1D42]">
                    <th class="text-left py-2.5 px-4"><button type="button" data-stud-sort="name" class="hover:text-[#2563EB] cursor-pointer">Student Name${ACLC.utils.sortArrow(sortState, 'name')}</button></th>
                    <th class="text-left py-2.5 px-4"><button type="button" data-stud-sort="id" class="hover:text-[#2563EB] cursor-pointer">Student ID${ACLC.utils.sortArrow(sortState, 'id')}</button></th>
                    <th class="text-left py-2.5 px-4"><button type="button" data-stud-sort="program" class="hover:text-[#2563EB] cursor-pointer">Program${ACLC.utils.sortArrow(sortState, 'program')}</button></th>
                    <th class="text-left py-2.5 px-4"><button type="button" data-stud-sort="year" class="hover:text-[#2563EB] cursor-pointer">Year &amp; Section${ACLC.utils.sortArrow(sortState, 'year')}</button></th>
                    <th class="text-center py-2.5 px-4"><button type="button" data-stud-sort="status" class="hover:text-[#2563EB] cursor-pointer">Status${ACLC.utils.sortArrow(sortState, 'status')}</button></th>
                    <th class="text-center py-2.5 px-4">Clearance</th>
                  </tr>
                </thead>
                <tbody id="studentsTableBody" class="divide-y divide-[#CBD5E1]/70">
                  ${filtered.map((s, idx) => {
                    const clr = ACLC.documents ? ACLC.documents.getStudentClearance(s.id) : { cleared: true, statusLabel: 'Cleared' };
                    const clrBadge = clr.withdrawn || s.status === 'Withdrawn'
                      ? 'bg-[#F1F5F9] border border-[#CBD5E1] text-[#475569]'
                      : clr.cleared
                        ? 'bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669]'
                        : 'bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626]';
                    return `
                    <tr data-student-id="${esc(s.id)}" class="data-table-row cursor-pointer h-[46px] ${idx % 2 === 0 ? 'bg-[#F8FAFC]' : 'bg-[#E2E8F0]'} hover:bg-[#CBD5E1]/70">
                      <td class="py-2.5 px-4 font-semibold text-[#0F172A]">${esc(s.name)}</td>
                      <td class="py-2.5 px-4 font-medium text-[#1E293B] tabular-nums">${esc(s.id)}</td>
                      <td class="py-2.5 px-4 font-medium text-[#1E293B]">${esc(s.program)}</td>
                      <td class="py-2.5 px-4 text-[#334155]">${esc(s.year)} · ${esc(s.section)}</td>
                      <td class="py-2.5 px-4 text-center">
                        <span class="inline-block min-w-[84px] rounded-[4px] px-2.5 py-1 text-[12px] font-semibold ${statusStyles[s.status] || statusStyles['Pending']}">${esc(s.status)}</span>
                      </td>
                      <td class="py-2.5 px-4 text-center">
                        <span class="inline-block min-w-[88px] rounded-[4px] px-2.5 py-1 text-[12px] font-semibold ${clrBadge}">${esc(clr.statusLabel)}</span>
                      </td>
                    </tr>
                  `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          `}
        </div>
      </div>
    `;

    container.querySelector('#studentsClearFilter')?.addEventListener('click', () => {
      activeProgram = 'All';
      ACLC.store.setSearchQuery('');
      const gs = document.getElementById('globalSearch');
      if (gs) gs.value = '';
      render(container);
    });

    container.querySelectorAll('[data-stud-sort]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sortState = ACLC.utils.nextSortState(sortState, btn.getAttribute('data-stud-sort'));
        render(container);
      });
    });

    container.querySelectorAll('[data-prog-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeProgram = btn.getAttribute('data-prog-filter');
        render(container);
      });
    });

    container.querySelectorAll('tr[data-student-id]').forEach((row) => {
      row.addEventListener('click', () => {
        const sid = row.getAttribute('data-student-id');
        const student = ACLC.store.getState().students.find((x) => x.id === sid);
        if (!student) return;
        const clr = ACLC.documents
          ? ACLC.documents.getStudentClearance(student.id)
          : { cleared: true, statusLabel: 'Cleared', holds: [], gwa: null, totalPaid: 0 };

        const holdsHtml = clr.withdrawn || student.status === 'Withdrawn'
          ? '<p class="text-[13px] font-medium text-[#475569]">Withdrawn — Student has permanently left the school.</p>'
          : clr.cleared
            ? '<p class="text-[13px] font-medium text-[#059669]">All Clear — Eligible for enrollment and document release.</p>'
            : `<ul class="space-y-2">
                ${clr.holds.map((h) => `
                  <li class="flex items-center justify-between gap-2 text-[13px]">
                    <span class="text-[#991B1B]"><strong>${esc(h.area)}:</strong> ${esc(h.reason)}</span>
                    <button type="button" data-jump-nav="${esc(h.nav)}" class="text-[12px] font-semibold text-[#2563EB] hover:underline shrink-0">Resolve</button>
                  </li>
                `).join('')}
              </ul>`;

        const drawerClrBadge = clr.withdrawn || student.status === 'Withdrawn'
          ? 'bg-[#F1F5F9] border border-[#CBD5E1] text-[#475569]'
          : clr.cleared
            ? 'bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669]'
            : 'bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626]';

        ACLC.motion.openDrawer('Student Record', `
          <div class="space-y-5 text-[13.5px]">
            <div class="pb-3 border-b border-[#E2E8F0] flex items-start justify-between gap-3">
              <div>
                <div class="text-[18px] font-bold text-[#0A1D42]">${esc(student.name)}</div>
                <div class="text-[13px] text-[#64748B] tabular-nums mt-0.5">${esc(student.id)}</div>
              </div>
              <span class="inline-block rounded-[4px] px-2.5 py-1 text-[12px] font-semibold shrink-0 ${drawerClrBadge}">
                ${esc(clr.statusLabel)}
              </span>
            </div>

            <div class="grid grid-cols-2 gap-4">
              <div><div class="text-[12px] text-[#64748B]">Program</div><div class="font-semibold text-[#0F172A]">${esc(student.program)}</div></div>
              <div><div class="text-[12px] text-[#64748B]">Year Level</div><div class="font-semibold text-[#0F172A]">${esc(student.year)}</div></div>
              <div><div class="text-[12px] text-[#64748B]">Section</div><div class="font-semibold text-[#0F172A]">${esc(student.section)}</div></div>
              <div><div class="text-[12px] text-[#64748B]">GWA</div><div class="font-semibold text-[#0F172A] tabular-nums">${clr.gwa !== null ? clr.gwa.toFixed(2) : 'In Progress'}</div></div>
            </div>

            <div>
              <div class="text-[12px] text-[#64748B]">Institutional Email</div>
              <div class="font-medium text-[#2563EB] mt-0.5">${esc(student.email)}</div>
            </div>

            <div class="pt-3 border-t border-[#E2E8F0] space-y-2">
              <div class="text-[12px] font-bold uppercase tracking-wider text-[#475569]">Clearance Check</div>
              ${holdsHtml}
            </div>

            <div class="pt-3 border-t border-[#E2E8F0] space-y-2.5">
              <div class="text-[12px] font-bold uppercase tracking-wider text-[#475569]">Official Documents</div>
              <div class="flex flex-wrap items-center gap-2">
                <button type="button" data-print-doc="cor" class="tactile-btn tactile-btn-primary">Print COR</button>
                <button type="button" data-print-doc="grades" class="btn-secondary">Grade Slip</button>
                <button type="button" data-print-doc="soa" class="btn-secondary">Statement of Account</button>
              </div>
            </div>

            <details class="pt-3 border-t border-[#E2E8F0]">
              <summary class="text-[12.5px] font-semibold text-[#0A1D42] cursor-pointer">Edit or Delete Student</summary>
              <form id="editStudentForm" class="mt-3 space-y-2.5 text-[12.5px]">
                <div>
                  <label class="block text-[#475569] mb-1">Full Name</label>
                  <input id="editStudName" type="text" value="${esc(student.name)}" required class="w-full border border-[#CBD5E1] rounded-[6px] px-2.5 py-1.5 text-[#0F172A]" />
                </div>
                <div class="grid grid-cols-2 gap-2">
                  <div>
                    <label class="block text-[#475569] mb-1">Year Level</label>
                    <input id="editStudYear" type="text" value="${esc(student.year)}" class="w-full border border-[#CBD5E1] rounded-[6px] px-2.5 py-1.5 text-[#0F172A]" />
                  </div>
                  <div>
                    <label class="block text-[#475569] mb-1">Section</label>
                    <input id="editStudSection" type="text" value="${esc(student.section)}" class="w-full border border-[#CBD5E1] rounded-[6px] px-2.5 py-1.5 text-[#0F172A]" />
                  </div>
                </div>
                <div>
                  <label class="block text-[#475569] mb-1">Enrollment / Clearance Status</label>
                  <select id="editStudStatus" class="w-full border border-[#CBD5E1] rounded-[6px] px-2.5 py-1.5 bg-white text-[#0F172A]">
                    ${['Enrolled', 'Pending', 'Incomplete', 'Withdrawn'].map((st) => `
                      <option value="${st}" ${student.status === st ? 'selected' : ''}>${st === 'Withdrawn' ? 'Withdrawn (Left School Permanently)' : st}</option>
                    `).join('')}
                  </select>
                </div>
                <div class="flex items-center justify-between pt-2">
                  <button type="button" id="deleteStudentBtn" class="text-[12.5px] font-semibold text-[#DC2626] hover:underline">Delete Student</button>
                  <button type="submit" id="saveStudentBtn" class="btn-secondary opacity-60 cursor-default">Save Changes</button>
                </div>
              </form>
            </details>
          </div>
        `);

        const drawerBody = document.getElementById('detailDrawerBody');
        const editStudentForm = drawerBody?.querySelector('#editStudentForm');
        const saveStudentBtn = drawerBody?.querySelector('#saveStudentBtn');
        const dirtyStudCtl = ACLC.utils.bindDirtySave(editStudentForm, saveStudentBtn);
        drawerBody?.querySelectorAll('[data-print-doc]').forEach((btn) => {
          btn.addEventListener('click', () => {
            ACLC.documents?.printDocument(btn.getAttribute('data-print-doc'), student.id);
          });
        });
        drawerBody?.querySelectorAll('[data-jump-nav]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const targetNav = btn.getAttribute('data-jump-nav');
            ACLC.motion.closeDrawer();
            const navBtn = document.querySelector(`.nav-item[data-nav="${targetNav}"]`);
            navBtn?.click();
          });
        });
        editStudentForm?.addEventListener('submit', (e) => {
          e.preventDefault();
          ACLC.store.updateStudent(student.id, {
            name: drawerBody.querySelector('#editStudName').value.trim(),
            year: drawerBody.querySelector('#editStudYear').value.trim(),
            section: drawerBody.querySelector('#editStudSection').value.trim(),
            status: drawerBody.querySelector('#editStudStatus').value
          });
          dirtyStudCtl.reset();
          ACLC.motion.closeDrawer();
          ACLC.motion.showToast(`Updated ${student.id}`);
        });
        drawerBody?.querySelector('#deleteStudentBtn')?.addEventListener('click', () => {
          ACLC.motion.confirmDelete(`Are you sure you want to delete student ${student.name} (${student.id})?`, () => {
            ACLC.store.deleteStudent(student.id);
            ACLC.motion.closeDrawer();
            ACLC.motion.showToast(`Deleted ${student.name}`);
          });
        });
      });
    });

    ACLC.motion.animateRows(container.querySelector('#studentsTableBody'));
  }

  ACLC.panels = ACLC.panels || {};
  ACLC.panels.Students = { render };
})(typeof window !== 'undefined' ? window : globalThis);
