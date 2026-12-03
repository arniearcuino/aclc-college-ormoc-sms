/**
 * Grades & Encoding Panel
 * Allows inspecting and updating final grades via slide-over drawer.
 */
(function (global) {
  'use strict';

  const ACLC = (global.ACLC = global.ACLC || {});
  let sortState = { key: null, step: 0 };

  function render(container) {
    const state = ACLC.store.getState();
    const esc = ACLC.utils.escapeHtml;
    const q = state.searchQuery.trim().toLowerCase();

    // Ensure every student in Students Directory appears in Grades (pending at top by default)
    const existingBySid = new Set(state.grades.map((g) => g.studentId));
    const missingStudents = state.students
      .filter((s) => !existingBySid.has(s.id))
      .map((s) => {
        const matchedCourse = state.courses.find((c) => c.section === s.section) || state.courses.find((c) => c.program === s.program);
        return {
          studentId: s.id,
          name: s.name,
          course: matchedCourse ? matchedCourse.code : s.program,
          prelim: null,
          midterm: null,
          prefinal: null,
          final: null,
          remarks: 'In Progress'
        };
      });

    const combined = [...state.grades, ...missingStudents];
    const filteredList = combined.filter((g) =>
      !q || g.name.toLowerCase().includes(q) || g.studentId.toLowerCase().includes(q) || g.course.toLowerCase().includes(q)
    );
    const defaultSorted = (!sortState.key || sortState.step === 0)
      ? filteredList.slice().sort((a, b) => {
          const aPending = a.final === null || a.remarks === 'In Progress' ? 0 : 1;
          const bPending = b.final === null || b.remarks === 'In Progress' ? 0 : 1;
          return aPending - bPending;
        })
      : filteredList;
    const filtered = ACLC.utils.sortByState(defaultSorted, sortState, ['prelim', 'midterm', 'prefinal', 'final']);

    container.innerHTML = `
      <div class="space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 class="text-[22px] font-bold text-[#0A1D42] tracking-[-0.015em]">Grades &amp; Encoding</h2>
            <p class="text-[13px] text-[#64748B]">Click any student row to encode or update Prelim, Midterm, Pre-Final, and Final grades</p>
          </div>
          <button type="button" data-export-sheet="Grades" class="btn-secondary">Export Excel</button>
        </div>

        <div class="bg-white rounded-[10px] shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
          ${filtered.length === 0 ? ACLC.utils.emptyCatHtml(
            state.grades.length === 0 ? 'No grade records yet.' : 'No grade records match your search.',
            state.grades.length > 0 ? '<button type="button" id="gradesClearBtn" class="btn-secondary">Clear search</button>' : ''
          ) : `
            <div class="overflow-x-auto">
              <table class="w-full border-collapse min-w-[740px] text-[13.5px]">
                <thead>
                  <tr class="bg-[#F1F5F9] border-b border-[#CBD5E1] text-[12.5px] font-bold text-[#0A1D42]">
                    <th class="text-left py-2.5 px-4"><button type="button" data-grade-sort="name" class="hover:text-[#2563EB] cursor-pointer">Student Name${ACLC.utils.sortArrow(sortState, 'name')}</button></th>
                    <th class="text-left py-2.5 px-4"><button type="button" data-grade-sort="studentId" class="hover:text-[#2563EB] cursor-pointer">Student ID${ACLC.utils.sortArrow(sortState, 'studentId')}</button></th>
                    <th class="text-left py-2.5 px-4"><button type="button" data-grade-sort="course" class="hover:text-[#2563EB] cursor-pointer">Course${ACLC.utils.sortArrow(sortState, 'course')}</button></th>
                    <th class="text-right py-2.5 px-3"><button type="button" data-grade-sort="prelim" class="hover:text-[#2563EB] cursor-pointer">Prelim${ACLC.utils.sortArrow(sortState, 'prelim')}</button></th>
                    <th class="text-right py-2.5 px-3"><button type="button" data-grade-sort="midterm" class="hover:text-[#2563EB] cursor-pointer">Midterm${ACLC.utils.sortArrow(sortState, 'midterm')}</button></th>
                    <th class="text-right py-2.5 px-3"><button type="button" data-grade-sort="prefinal" class="hover:text-[#2563EB] cursor-pointer">Pre-Final${ACLC.utils.sortArrow(sortState, 'prefinal')}</button></th>
                    <th class="text-right py-2.5 px-3"><button type="button" data-grade-sort="final" class="hover:text-[#2563EB] cursor-pointer">Final${ACLC.utils.sortArrow(sortState, 'final')}</button></th>
                    <th class="text-center py-2.5 px-4"><button type="button" data-grade-sort="remarks" class="hover:text-[#2563EB] cursor-pointer">Remarks${ACLC.utils.sortArrow(sortState, 'remarks')}</button></th>
                  </tr>
                </thead>
                <tbody id="gradesTableBody" class="divide-y divide-[#CBD5E1]/70">
                  ${filtered.map((g, idx) => `
                    <tr data-grade-sid="${esc(g.studentId)}" data-grade-course="${esc(g.course)}" class="data-table-row cursor-pointer h-[46px] ${idx % 2 === 0 ? 'bg-[#F8FAFC]' : 'bg-[#E2E8F0]'} hover:bg-[#CBD5E1]/70">
                      <td class="py-2.5 px-4 font-semibold text-[#0F172A]">${esc(g.name)}</td>
                      <td class="py-2.5 px-4 tabular-nums text-[#1E293B]">${esc(g.studentId)}</td>
                      <td class="py-2.5 px-4 font-medium text-[#1E293B]">${esc(g.course)}</td>
                      <td class="py-2.5 px-3 text-right tabular-nums">${g.prelim != null ? Number(g.prelim).toFixed(2) : '—'}</td>
                      <td class="py-2.5 px-3 text-right tabular-nums">${g.midterm != null ? Number(g.midterm).toFixed(2) : '—'}</td>
                      <td class="py-2.5 px-3 text-right tabular-nums">${g.prefinal != null ? Number(g.prefinal).toFixed(2) : '—'}</td>
                      <td class="py-2.5 px-3 text-right font-bold tabular-nums text-[#0A1D42]">${g.final != null ? Number(g.final).toFixed(2) : '—'}</td>
                      <td class="py-2.5 px-4 text-center">
                        <span class="inline-block min-w-[84px] rounded-[4px] px-2.5 py-1 text-[12px] font-semibold ${g.remarks === 'Passed' ? 'bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669]' : g.remarks === 'Failed' ? 'bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626]' : 'bg-[#EFF6FF] border border-[#BFDBFE] text-[#2563EB]'}">${esc(g.remarks)}</span>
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

    container.querySelectorAll('[data-grade-sort]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sortState = ACLC.utils.nextSortState(sortState, btn.getAttribute('data-grade-sort'));
        render(container);
      });
    });

    container.querySelector('#gradesClearBtn')?.addEventListener('click', () => {
      ACLC.store.setSearchQuery('');
      const gs = document.getElementById('globalSearch');
      if (gs) gs.value = '';
      render(container);
    });

    container.querySelectorAll('tr[data-grade-sid]').forEach((row) => {
      row.addEventListener('click', () => {
        const sid = row.getAttribute('data-grade-sid');
        const course = row.getAttribute('data-grade-course');
        const rec = combined.find((x) => x.studentId === sid && x.course === course);
        if (!rec) return;

        ACLC.motion.openDrawer('Encode Student Grade', `
          <form id="encodeGradeForm" class="space-y-4 text-[13.5px]">
            <div class="pb-3 border-b border-[#E2E8F0]">
              <div class="text-[17px] font-bold text-[#0A1D42]">${esc(rec.name)}</div>
              <div class="text-[13px] text-[#64748B] tabular-nums">${esc(rec.studentId)} · ${esc(rec.course)}</div>
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label for="prelimGradeInput" class="block text-[12.5px] font-medium text-[#334155] mb-1">Prelim (1.00 – 5.00)</label>
                <input id="prelimGradeInput" type="number" step="0.25" min="1.00" max="5.00" value="${rec.prelim != null ? rec.prelim : ''}" placeholder="Pending" class="w-full border border-[#E2E8F0] rounded-[6px] px-3 py-2 tabular-nums text-[#0F172A]" />
              </div>
              <div>
                <label for="midtermGradeInput" class="block text-[12.5px] font-medium text-[#334155] mb-1">Midterm (1.00 – 5.00)</label>
                <input id="midtermGradeInput" type="number" step="0.25" min="1.00" max="5.00" value="${rec.midterm != null ? rec.midterm : ''}" placeholder="Pending" class="w-full border border-[#E2E8F0] rounded-[6px] px-3 py-2 tabular-nums text-[#0F172A]" />
              </div>
              <div>
                <label for="prefinalGradeInput" class="block text-[12.5px] font-medium text-[#334155] mb-1">Pre-Final (1.00 – 5.00)</label>
                <input id="prefinalGradeInput" type="number" step="0.25" min="1.00" max="5.00" value="${rec.prefinal != null ? rec.prefinal : ''}" placeholder="Pending" class="w-full border border-[#E2E8F0] rounded-[6px] px-3 py-2 tabular-nums text-[#0F172A]" />
              </div>
              <div>
                <label for="finalGradeInput" class="block text-[12.5px] font-medium text-[#334155] mb-1">Final (1.00 – 5.00)</label>
                <input id="finalGradeInput" type="number" step="0.25" min="1.00" max="5.00" value="${rec.final != null ? rec.final : ''}" placeholder="Pending" class="w-full border border-[#E2E8F0] rounded-[6px] px-3 py-2 tabular-nums text-[#0F172A]" />
              </div>
            </div>
            <div class="flex items-center justify-between gap-2 pt-2">
              <button type="button" id="deleteGradeBtn" class="text-[12.5px] font-semibold text-[#DC2626] hover:underline">Delete</button>
              <div class="flex gap-2">
                <button type="button" id="cancelGradeBtn" class="btn-secondary">Cancel</button>
                <button type="submit" id="saveGradeBtn" class="btn-secondary opacity-60 cursor-default">Save Changes</button>
              </div>
            </div>
          </form>
        `);

        const gradeForm = document.getElementById('encodeGradeForm');
        const saveGradeBtn = document.getElementById('saveGradeBtn');
        const dirtyGradeCtl = ACLC.utils.bindDirtySave(gradeForm, saveGradeBtn);

        document.getElementById('deleteGradeBtn')?.addEventListener('click', () => {
          ACLC.motion.confirmDelete(`Are you sure you want to delete the grade for ${rec.name} (${course})?`, () => {
            ACLC.store.deleteGrade(sid, course);
            ACLC.motion.closeDrawer();
            ACLC.motion.showToast(`Deleted grade for ${rec.name}`);
            render(container);
          });
        });

        document.getElementById('cancelGradeBtn')?.addEventListener('click', () => ACLC.motion.closeDrawer());
        gradeForm?.addEventListener('submit', (e) => {
          e.preventDefault();
          const preVal = document.getElementById('prelimGradeInput').value;
          const midVal = document.getElementById('midtermGradeInput').value;
          const prefinVal = document.getElementById('prefinalGradeInput').value;
          const finVal = document.getElementById('finalGradeInput').value;
          if (ACLC.store.updateGrade(sid, course, finVal, midVal, preVal, prefinVal)) {
            dirtyGradeCtl.reset();
            ACLC.motion.closeDrawer();
            ACLC.motion.showToast(`Saved grade for ${rec.name}`);
            render(container);
          } else {
            ACLC.motion.showToast('Enter a valid grade between 1.00 and 5.00');
          }
        });
      });
    });

    ACLC.motion.animateRows(container.querySelector('#gradesTableBody'));
  }

  ACLC.panels = ACLC.panels || {};
  ACLC.panels.Grades = { render };
})(typeof window !== 'undefined' ? window : globalThis);
