/**
 * Courses & Sections Panel
 */
(function (global) {
  'use strict';

  const ACLC = (global.ACLC = global.ACLC || {});
  let progFilter = 'All';

  function render(container) {
    const state = ACLC.store.getState();
    const esc = ACLC.utils.escapeHtml;
    const q = state.searchQuery.trim().toLowerCase();

    const filtered = state.courses.filter((c) => {
      const matchP = progFilter === 'All' || c.program === progFilter;
      const matchQ = !q || c.code.toLowerCase().includes(q) || c.title.toLowerCase().includes(q) || c.instructor.toLowerCase().includes(q);
      return matchP && matchQ;
    });

    container.innerHTML = `
      <div class="space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 class="text-[22px] font-bold text-[#0A1D42] tracking-[-0.015em]">Courses &amp; Sections</h2>
            <p class="text-[13px] text-[#64748B]">Active subject offerings and room assignments</p>
          </div>
          <div class="flex flex-wrap items-center gap-2.5">
            <button type="button" data-export-sheet="Courses" class="btn-secondary">Export Excel</button>
            <div class="segmented-tabs" role="tablist" aria-label="Program filter">
              ${['All', ...(state.settings.programs || ['BSIT', 'BSBA', 'BSED'])].map((p) => `
                <button type="button" role="tab" aria-selected="${progFilter === p}" data-course-prog="${esc(p)}" class="segmented-tab ${progFilter === p ? 'is-active' : ''}">${esc(p)}</button>
              `).join('')}
            </div>
          </div>
        </div>

        <div class="bg-white rounded-[10px] shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
          ${filtered.length === 0 ? ACLC.utils.emptyCatHtml(
            state.courses.length === 0 ? 'No courses or sections added yet.' : 'No courses match the current filter.',
            state.courses.length > 0 ? '<button type="button" id="coursesClearBtn" class="btn-secondary">Clear filters</button>' : ''
          ) : `
            <div class="overflow-x-auto">
              <table class="w-full border-collapse min-w-[700px] text-[13.5px]">
                <thead>
                  <tr class="bg-[#F1F5F9] border-b border-[#CBD5E1] text-[12.5px] font-bold text-[#0A1D42]">
                    <th class="text-left py-2.5 px-4">Code</th>
                    <th class="text-left py-2.5 px-4">Course Title</th>
                    <th class="text-left py-2.5 px-4">Section</th>
                    <th class="text-left py-2.5 px-4">Schedule &amp; Room</th>
                    <th class="text-left py-2.5 px-4">Instructor</th>
                    <th class="text-right py-2.5 px-4">Capacity</th>
                  </tr>
                </thead>
                <tbody id="coursesTableBody" class="divide-y divide-[#CBD5E1]/70">
                  ${filtered.map((c, idx) => `
                    <tr data-course-code="${esc(c.code)}" class="data-table-row cursor-pointer h-[48px] ${idx % 2 === 0 ? 'bg-[#F8FAFC]' : 'bg-[#E2E8F0]'} hover:bg-[#CBD5E1]/70">
                      <td class="py-2.5 px-4 font-bold text-[#0A1D42] tabular-nums">${esc(c.code)}</td>
                      <td class="py-2.5 px-4 font-medium text-[#0F172A]">${esc(c.title)} <span class="text-[12px] text-[#64748B]">(${c.units} units)</span></td>
                      <td class="py-2.5 px-4 text-[#1E293B]">${esc(c.section)}</td>
                      <td class="py-2.5 px-4 text-[#334155] tabular-nums">${esc(c.schedule)} · ${esc(c.room)}</td>
                      <td class="py-2.5 px-4 text-[#1E293B]">${esc(c.instructor)}</td>
                      <td class="py-2.5 px-4 text-right font-semibold tabular-nums text-[#0A1D42]">${c.enrolled}/${c.capacity}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `}
        </div>
      </div>
    `;

    container.querySelector('#coursesClearBtn')?.addEventListener('click', () => {
      progFilter = 'All';
      ACLC.store.setSearchQuery('');
      const gs = document.getElementById('globalSearch');
      if (gs) gs.value = '';
      render(container);
    });

    container.querySelectorAll('[data-course-prog]').forEach((btn) => {
      btn.addEventListener('click', () => {
        progFilter = btn.getAttribute('data-course-prog');
        render(container);
      });
    });

    container.querySelectorAll('tr[data-course-code]').forEach((row) => {
      row.addEventListener('click', () => {
        const code = row.getAttribute('data-course-code');
        const c = ACLC.store.getState().courses.find((x) => x.code === code);
        if (!c) return;
        ACLC.motion.openDrawer('Course Section Details', `
          <div class="space-y-4 text-[13.5px]">
            <div class="pb-3 border-b border-[#E2E8F0]">
              <div class="text-[18px] font-bold text-[#0A1D42]">${esc(c.code)} — ${esc(c.title)}</div>
              <div class="text-[13px] text-[#64748B] mt-0.5">${esc(c.program)} · ${esc(c.section)}</div>
            </div>
            <div class="grid grid-cols-2 gap-4">
              <div><div class="text-[12px] text-[#64748B]">Schedule</div><div class="font-semibold tabular-nums">${esc(c.schedule)}</div></div>
              <div><div class="text-[12px] text-[#64748B]">Room</div><div class="font-semibold">${esc(c.room)}</div></div>
              <div><div class="text-[12px] text-[#64748B]">Units</div><div class="font-semibold tabular-nums">${c.units} units</div></div>
              <div><div class="text-[12px] text-[#64748B]">Enrolled</div><div class="font-semibold tabular-nums">${c.enrolled} / ${c.capacity}</div></div>
            </div>
            <div><div class="text-[12px] text-[#64748B]">Assigned Instructor</div><div class="font-semibold text-[#0A1D42] mt-0.5">${esc(c.instructor)}</div></div>
            <div class="pt-3 border-t border-[#E2E8F0] flex justify-end">
              <button type="button" id="deleteCourseBtn" class="text-[12.5px] font-semibold text-[#DC2626] hover:underline">Delete Course</button>
            </div>
          </div>
        `);
        document.getElementById('deleteCourseBtn')?.addEventListener('click', () => {
          ACLC.store.deleteCourse(c.code);
          ACLC.motion.closeDrawer();
          ACLC.motion.showToast(`Deleted ${c.code}`);
        });
      });
    });

    ACLC.motion.animateRows(container.querySelector('#coursesTableBody'));
  }

  ACLC.panels = ACLC.panels || {};
  ACLC.panels['Courses & Sections'] = { render };
})(typeof window !== 'undefined' ? window : globalThis);
