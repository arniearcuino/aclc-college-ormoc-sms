/**
 * Grades & Encoding Panel
 * Allows inspecting and updating final grades via slide-over drawer.
 */
(function (global) {
  'use strict';

  const ACLC = (global.ACLC = global.ACLC || {});

  function render(container) {
    const state = ACLC.store.getState();
    const esc = ACLC.utils.escapeHtml;
    const q = state.searchQuery.trim().toLowerCase();

    const filtered = state.grades.filter((g) =>
      !q || g.name.toLowerCase().includes(q) || g.studentId.toLowerCase().includes(q) || g.course.toLowerCase().includes(q)
    );

    container.innerHTML = `
      <div class="space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 class="text-[22px] font-bold text-[#0A1D42] tracking-[-0.015em]">Grades &amp; Encoding</h2>
            <p class="text-[13px] text-[#64748B]">Click any student row to encode or update final grade</p>
          </div>
          <button type="button" data-export-sheet="Grades" class="btn-secondary">Export Excel</button>
        </div>

        <div class="bg-white rounded-[10px] shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
          ${filtered.length === 0 ? ACLC.utils.emptyCatHtml(
            state.grades.length === 0 ? 'No grade records yet.' : 'No grade records match your search.',
            state.grades.length > 0 ? '<button type="button" id="gradesClearBtn" class="btn-secondary">Clear search</button>' : ''
          ) : `
            <div class="overflow-x-auto">
              <table class="w-full border-collapse min-w-[620px] text-[13.5px]">
                <thead>
                  <tr class="bg-[#F1F5F9] border-b border-[#CBD5E1] text-[12.5px] font-bold text-[#0A1D42]">
                    <th class="text-left py-2.5 px-4">Student Name</th>
                    <th class="text-left py-2.5 px-4">Student ID</th>
                    <th class="text-left py-2.5 px-4">Course</th>
                    <th class="text-right py-2.5 px-4">Midterm</th>
                    <th class="text-right py-2.5 px-4">Final</th>
                    <th class="text-center py-2.5 px-4">Remarks</th>
                  </tr>
                </thead>
                <tbody id="gradesTableBody" class="divide-y divide-[#CBD5E1]/70">
                  ${filtered.map((g, idx) => `
                    <tr data-grade-sid="${esc(g.studentId)}" data-grade-course="${esc(g.course)}" class="data-table-row cursor-pointer h-[46px] ${idx % 2 === 0 ? 'bg-[#F8FAFC]' : 'bg-[#E2E8F0]'} hover:bg-[#CBD5E1]/70">
                      <td class="py-2.5 px-4 font-semibold text-[#0F172A]">${esc(g.name)}</td>
                      <td class="py-2.5 px-4 tabular-nums text-[#1E293B]">${esc(g.studentId)}</td>
                      <td class="py-2.5 px-4 font-medium text-[#1E293B]">${esc(g.course)}</td>
                      <td class="py-2.5 px-4 text-right tabular-nums">${g.midterm !== null ? g.midterm.toFixed(2) : '—'}</td>
                      <td class="py-2.5 px-4 text-right font-bold tabular-nums text-[#0A1D42]">${g.final !== null ? g.final.toFixed(2) : '—'}</td>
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
        const rec = ACLC.store.getState().grades.find((x) => x.studentId === sid && x.course === course);
        if (!rec) return;

        ACLC.motion.openDrawer('Encode Final Grade', `
          <form id="encodeGradeForm" class="space-y-4 text-[13.5px]">
            <div class="pb-3 border-b border-[#E2E8F0]">
              <div class="text-[17px] font-bold text-[#0A1D42]">${esc(rec.name)}</div>
              <div class="text-[13px] text-[#64748B] tabular-nums">${esc(rec.studentId)} · ${esc(rec.course)}</div>
            </div>
            <div>
              <label for="finalGradeInput" class="block text-[12.5px] font-medium text-[#334155] mb-1">Final Grade (1.00 – 5.00)</label>
              <input id="finalGradeInput" type="number" step="0.25" min="1.00" max="5.00" required value="${rec.final !== null ? rec.final : ''}" class="w-full border border-[#E2E8F0] rounded-[6px] px-3 py-2 tabular-nums text-[#0F172A]" />
            </div>
            <div class="flex items-center justify-between gap-2 pt-2">
              <button type="button" id="deleteGradeBtn" class="text-[12.5px] font-semibold text-[#DC2626] hover:underline">Delete</button>
              <div class="flex gap-2">
                <button type="button" id="cancelGradeBtn" class="btn-secondary">Cancel</button>
                <button type="submit" class="tactile-btn tactile-btn-primary">Save Grade</button>
              </div>
            </div>
          </form>
        `);

        document.getElementById('deleteGradeBtn')?.addEventListener('click', () => {
          ACLC.store.deleteGrade(sid, course);
          ACLC.motion.closeDrawer();
          ACLC.motion.showToast(`Deleted grade for ${rec.name}`);
          render(container);
        });

        document.getElementById('cancelGradeBtn')?.addEventListener('click', () => ACLC.motion.closeDrawer());
        document.getElementById('encodeGradeForm')?.addEventListener('submit', (e) => {
          e.preventDefault();
          const val = document.getElementById('finalGradeInput').value;
          if (ACLC.store.updateGrade(sid, course, val)) {
            ACLC.motion.closeDrawer();
            ACLC.motion.showToast(`Saved final grade for ${rec.name}`);
            render(container);
          }
        });
      });
    });

    ACLC.motion.animateRows(container.querySelector('#gradesTableBody'));
  }

  ACLC.panels = ACLC.panels || {};
  ACLC.panels.Grades = { render };
})(typeof window !== 'undefined' ? window : globalThis);
