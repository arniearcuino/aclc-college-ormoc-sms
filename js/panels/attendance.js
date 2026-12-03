/**
 * Attendance Tracker Panel
 * Segmented Present / Late / Absent toggles per student.
 */
(function (global) {
  'use strict';

  const ACLC = (global.ACLC = global.ACLC || {});
  let courseFilter = 'All';
  let isUnlocked = false;
  let sortState = { key: null, step: 0 };

  function render(container) {
    const state = ACLC.store.getState();
    const esc = ACLC.utils.escapeHtml;
    const q = state.searchQuery.trim().toLowerCase();
    // Ensure every student in Students Directory appears in Attendance Log
    const existingBySid = new Set(state.attendance.map((a) => a.studentId));
    const missingStudents = state.students
      .filter((s) => !existingBySid.has(s.id))
      .map((s) => {
        const matchedCourse = state.courses.find((c) => c.section === s.section) || state.courses.find((c) => c.program === s.program);
        return {
          studentId: s.id,
          name: s.name,
          course: matchedCourse ? matchedCourse.code : s.program,
          section: s.section || '',
          status: ''
        };
      });
    const combined = [...state.attendance, ...missingStudents];
    const courses = ['All', ...Array.from(new Set(combined.map((a) => a.course)))];

    const filtered = ACLC.utils.sortByState(combined.filter((a) => {
      const matchCourse = courseFilter === 'All' || a.course === courseFilter;
      const matchQuery = !q || a.name.toLowerCase().includes(q) || a.studentId.toLowerCase().includes(q) || a.course.toLowerCase().includes(q) || a.section.toLowerCase().includes(q);
      return matchCourse && matchQuery;
    }), sortState);

    const lockIcon = isUnlocked
      ? '<svg class="w-4 h-4 text-[#059669]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/></svg>'
      : '<svg class="w-4 h-4 text-[#DC2626]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>';

    container.innerHTML = `
      <div class="space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div class="flex items-center gap-3">
            <div>
              <h2 class="text-[22px] font-bold text-[#0A1D42] tracking-[-0.015em]">Attendance Log</h2>
              <p class="text-[13px] text-[#64748B] tabular-nums">${filtered.length} attendance records · ${isUnlocked ? '<span class="text-[#059669] font-semibold">Unlocked</span>' : '<span class="text-[#64748B]">Locked</span>'}</p>
            </div>
            <button type="button" id="attLockToggleBtn" class="btn-secondary !px-2.5 !min-h-[34px]" title="${isUnlocked ? 'Lock attendance' : 'Unlock to edit attendance'}" aria-label="${isUnlocked ? 'Lock attendance' : 'Unlock attendance'}">
              ${lockIcon}
            </button>
          </div>
          <div class="flex flex-wrap items-center gap-2.5">
            <button type="button" data-export-sheet="Attendance" class="btn-secondary">Export Excel</button>
            <div class="segmented-tabs" role="tablist" aria-label="Course filter">
              ${courses.map((c) => `
                <button type="button" role="tab" aria-selected="${courseFilter === c}" data-att-course="${esc(c)}" class="segmented-tab ${courseFilter === c ? 'is-active' : ''}">${esc(c)}</button>
              `).join('')}
            </div>
          </div>
        </div>

        <div class="bg-white rounded-[10px] shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
          ${filtered.length === 0 ? ACLC.utils.emptyCatHtml(
            state.attendance.length === 0 ? 'No attendance records yet.' : 'No attendance records match the current filter.',
            state.attendance.length > 0 ? '<button type="button" id="attendanceClearBtn" class="btn-secondary">Clear filters</button>' : ''
          ) : `
            <div class="overflow-x-auto">
              <table class="w-full border-collapse min-w-[620px] text-[13.5px]">
                <thead>
                  <tr class="bg-[#F1F5F9] border-b border-[#CBD5E1] text-[12.5px] font-bold text-[#0A1D42]">
                    <th class="text-left py-2.5 px-4"><button type="button" data-att-sort="name" class="hover:text-[#2563EB] cursor-pointer">Student${ACLC.utils.sortArrow(sortState, 'name')}</button></th>
                    <th class="text-left py-2.5 px-4"><button type="button" data-att-sort="studentId" class="hover:text-[#2563EB] cursor-pointer">Student ID${ACLC.utils.sortArrow(sortState, 'studentId')}</button></th>
                    <th class="text-left py-2.5 px-4"><button type="button" data-att-sort="course" class="hover:text-[#2563EB] cursor-pointer">Course &amp; Section${ACLC.utils.sortArrow(sortState, 'course')}</button></th>
                    <th class="text-right py-2.5 px-4"><button type="button" data-att-sort="status" class="hover:text-[#2563EB] cursor-pointer">Mark Status${ACLC.utils.sortArrow(sortState, 'status')}</button></th>
                  </tr>
                </thead>
                <tbody id="attendanceTableBody" class="divide-y divide-[#CBD5E1]/70">
                  ${filtered.map((row, idx) => `
                    <tr class="data-table-row h-[48px] ${idx % 2 === 0 ? 'bg-[#F8FAFC]' : 'bg-[#E2E8F0]'}">
                      <td class="py-2.5 px-4 font-semibold text-[#0F172A]">${esc(row.name)}</td>
                      <td class="py-2.5 px-4 tabular-nums text-[#1E293B]">${esc(row.studentId)}</td>
                      <td class="py-2.5 px-4 text-[#334155]">${esc(row.course)} · ${esc(row.section)}</td>
                      <td class="py-2.5 px-4 text-right">
                        <div class="segmented-tabs inline-flex ${isUnlocked ? '' : 'opacity-65'}">
                          ${['Present', 'Late', 'Absent'].map((st) => `
                            <button type="button" ${isUnlocked ? '' : 'disabled'} data-att-sid="${esc(row.studentId)}" data-att-code="${esc(row.course)}" data-att-val="${st}" class="segmented-tab ${row.status === st ? 'is-active' : ''} ${isUnlocked ? '' : 'cursor-not-allowed'}">${st}</button>
                          `).join('')}
                        </div>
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

    container.querySelector('#attendanceClearBtn')?.addEventListener('click', () => {
      courseFilter = 'All';
      ACLC.store.setSearchQuery('');
      const gs = document.getElementById('globalSearch');
      if (gs) gs.value = '';
      render(container);
    });

    container.querySelectorAll('[data-att-sort]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sortState = ACLC.utils.nextSortState(sortState, btn.getAttribute('data-att-sort'));
        render(container);
      });
    });

    container.querySelectorAll('[data-att-course]').forEach((btn) => {
      btn.addEventListener('click', () => {
        courseFilter = btn.getAttribute('data-att-course');
        render(container);
      });
    });

    container.querySelector('#attLockToggleBtn')?.addEventListener('click', () => {
      isUnlocked = !isUnlocked;
      ACLC.motion.showToast(isUnlocked ? 'Attendance unlocked — select status to update & auto-lock' : 'Attendance locked');
      render(container);
    });

    container.querySelectorAll('[data-att-val]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!isUnlocked) return;
        const sid = btn.getAttribute('data-att-sid');
        const code = btn.getAttribute('data-att-code');
        const val = btn.getAttribute('data-att-val');
        if (ACLC.store.updateAttendanceStatus(sid, code, val)) {
          const shouldAutoLock = ACLC.store.getState().settings.autoLockAttendance !== false;
          if (shouldAutoLock) {
            isUnlocked = false;
            ACLC.motion.showToast(`Attendance updated: ${sid} (${val}) · Auto-locked`);
          } else {
            ACLC.motion.showToast(`Attendance updated: ${sid} (${val})`);
          }
          render(container);
        }
      });
    });

    ACLC.motion.animateRows(container.querySelector('#attendanceTableBody'));
  }

  ACLC.panels = ACLC.panels || {};
  ACLC.panels.Attendance = { render };
})(typeof window !== 'undefined' ? window : globalThis);
