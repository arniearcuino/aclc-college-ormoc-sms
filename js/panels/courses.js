/**
 * Courses & Sections Panel
 */
(function (global) {
  'use strict';

  const ACLC = (global.ACLC = global.ACLC || {});
  let progFilter = 'All';
  let sortState = { key: null, step: 0 };

  function buildSectionOptionsHtml(selectedSection) {
    const state = ACLC.store.getState();
    const esc = ACLC.utils.escapeHtml;
    const set = new Set();
    const programs = (state.settings && state.settings.programs) || ['BSIT', 'BSBA', 'BSED'];
    programs.forEach((p) => {
      ['1A', '1B', '2A', '2B', '3A', '3B', '4A', '4B'].forEach((yr) => set.add(`${p}-${yr}`));
    });
    (state.students || []).forEach((s) => { if (s.section) set.add(String(s.section).trim()); });
    (state.courses || []).forEach((c) => { if (c.section) set.add(String(c.section).trim()); });
    if (selectedSection) set.add(String(selectedSection).trim());
    return Array.from(set).sort().map((sec) => (
      `<option value="${esc(sec)}" ${sec === selectedSection ? 'selected' : ''}>${esc(sec)}</option>`
    )).join('');
  }

  function render(container) {
    const state = ACLC.store.getState();
    const esc = ACLC.utils.escapeHtml;
    const q = state.searchQuery.trim().toLowerCase();

    const filtered = ACLC.utils.sortByState(state.courses.filter((c) => {
      const matchP = progFilter === 'All' || c.program === progFilter;
      const matchQ = !q || c.code.toLowerCase().includes(q) || c.title.toLowerCase().includes(q) || c.instructor.toLowerCase().includes(q);
      return matchP && matchQ;
    }), sortState, ['enrolled', 'units']);

    container.innerHTML = `
      <div class="space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 class="text-[22px] font-bold text-[#0A1D42] tracking-[-0.015em]">Courses &amp; Sections</h2>
            <p class="text-[13px] text-[#64748B]">Active subject offerings and room assignments</p>
          </div>
          <div class="flex flex-wrap items-center gap-2.5">
            <button type="button" data-export-sheet="Courses" class="btn-secondary">Export Excel</button>
            <button type="button" id="openAddCourseBtn" class="tactile-btn tactile-btn-primary">
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              <span>Add Course</span>
            </button>
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="segmented-tabs flex-wrap" role="tablist" aria-label="Program filter">
            ${['All', ...(state.settings.programs || ['BSIT', 'BSBA', 'BSED'])].map((p) => `
              <button type="button" role="tab" aria-selected="${progFilter === p}" data-course-prog="${esc(p)}" class="segmented-tab ${progFilter === p ? 'is-active' : ''}">${esc(p)}</button>
            `).join('')}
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
                    <th class="text-left py-2.5 px-4"><button type="button" data-course-sort="code" class="hover:text-[#2563EB] cursor-pointer">Code${ACLC.utils.sortArrow(sortState, 'code')}</button></th>
                    <th class="text-left py-2.5 px-4"><button type="button" data-course-sort="title" class="hover:text-[#2563EB] cursor-pointer">Course Title${ACLC.utils.sortArrow(sortState, 'title')}</button></th>
                    <th class="text-left py-2.5 px-4"><button type="button" data-course-sort="section" class="hover:text-[#2563EB] cursor-pointer">Section${ACLC.utils.sortArrow(sortState, 'section')}</button></th>
                    <th class="text-left py-2.5 px-4"><button type="button" data-course-sort="schedule" class="hover:text-[#2563EB] cursor-pointer">Schedule &amp; Room${ACLC.utils.sortArrow(sortState, 'schedule')}</button></th>
                    <th class="text-left py-2.5 px-4"><button type="button" data-course-sort="instructor" class="hover:text-[#2563EB] cursor-pointer">Instructor${ACLC.utils.sortArrow(sortState, 'instructor')}</button></th>
                    <th class="text-right py-2.5 px-4"><button type="button" data-course-sort="enrolled" class="hover:text-[#2563EB] cursor-pointer">Capacity${ACLC.utils.sortArrow(sortState, 'enrolled')}</button></th>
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
                      <td class="py-2.5 px-4 text-right font-semibold tabular-nums">
                        ${c.enrolled > c.capacity
                          ? `<span class="inline-block rounded-[4px] px-2 py-0.5 text-[12px] font-bold bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626]">${c.enrolled}/${c.capacity}</span>`
                          : `<span class="${c.enrolled === c.capacity ? 'text-[#DC2626]' : 'text-[#0A1D42]'}">${c.enrolled}/${c.capacity}</span>`
                        }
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

    container.querySelector('#openAddCourseBtn')?.addEventListener('click', () => {
      const programs = ACLC.store.getState().settings.programs || ['BSIT', 'BSBA', 'BSED'];
      ACLC.motion.openDrawer('Add New Course & Section', `
        <form id="addCourseForm" class="space-y-3.5 text-[13px]">
          <div class="grid grid-cols-2 gap-3">
            <div><label class="block text-[12px] font-medium text-[#334155] mb-1">Course Code</label><input id="newCourseCode" type="text" required placeholder="IT 301" class="w-full border border-[#CBD5E1] rounded-[6px] px-3 py-1.5 uppercase" /></div>
            <div><label class="block text-[12px] font-medium text-[#334155] mb-1">Program</label><select id="newCourseProg" class="w-full border border-[#CBD5E1] rounded-[6px] px-3 py-1.5 bg-white">${programs.map((p) => `<option value="${esc(p)}">${esc(p)}</option>`).join('')}</select></div>
          </div>
          <div><label class="block text-[12px] font-medium text-[#334155] mb-1">Course Title</label><input id="newCourseTitle" type="text" required placeholder="Web Systems & Technologies" class="w-full border border-[#CBD5E1] rounded-[6px] px-3 py-1.5" /></div>
          <div class="grid grid-cols-2 gap-3">
            <div><label class="block text-[12px] font-medium text-[#334155] mb-1">Section</label><select id="newCourseSection" required class="w-full border border-[#CBD5E1] rounded-[6px] px-3 py-1.5 bg-white">${buildSectionOptionsHtml(`${programs[0] || 'BSIT'}-1A`)}</select></div>
            <div><label class="block text-[12px] font-medium text-[#334155] mb-1">Room</label><input id="newCourseRoom" type="text" required placeholder="Lab 202" class="w-full border border-[#CBD5E1] rounded-[6px] px-3 py-1.5" /></div>
          </div>
          <div><label class="block text-[12px] font-medium text-[#334155] mb-1">Schedule</label><input id="newCourseSched" type="text" required placeholder="MWF 10:00–11:00 AM" class="w-full border border-[#CBD5E1] rounded-[6px] px-3 py-1.5" /></div>
          <div class="grid grid-cols-2 gap-3">
            <div><label class="block text-[12px] font-medium text-[#334155] mb-1">Units</label><input id="newCourseUnits" type="number" min="1" max="12" value="3" class="w-full border border-[#CBD5E1] rounded-[6px] px-3 py-1.5 tabular-nums" /></div>
            <div><label class="block text-[12px] font-medium text-[#334155] mb-1">Capacity</label><input id="newCourseCap" type="number" min="1" value="45" class="w-full border border-[#CBD5E1] rounded-[6px] px-3 py-1.5 tabular-nums" /></div>
          </div>
          <div><label class="block text-[12px] font-medium text-[#334155] mb-1">Assigned Instructor</label><input id="newCourseInst" type="text" required placeholder="Engr. R. Magno" class="w-full border border-[#CBD5E1] rounded-[6px] px-3 py-1.5" /></div>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" id="cancelAddCourse" class="btn-secondary">Cancel</button>
            <button type="submit" class="tactile-btn tactile-btn-primary">Add Course</button>
          </div>
        </form>
      `);
      document.getElementById('cancelAddCourse')?.addEventListener('click', () => ACLC.motion.closeDrawer());
      document.getElementById('addCourseForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const created = ACLC.store.addCourse({
          code: document.getElementById('newCourseCode').value,
          program: document.getElementById('newCourseProg').value,
          title: document.getElementById('newCourseTitle').value,
          section: document.getElementById('newCourseSection').value,
          room: document.getElementById('newCourseRoom').value,
          schedule: document.getElementById('newCourseSched').value,
          units: document.getElementById('newCourseUnits').value,
          capacity: document.getElementById('newCourseCap').value,
          instructor: document.getElementById('newCourseInst').value
        });
        if (!created) {
          ACLC.motion.showToast('Course code already exists or is invalid');
          return;
        }
        ACLC.motion.closeDrawer();
        ACLC.motion.showToast(`Added ${created.code}`);
      });
    });

    container.querySelector('#coursesClearBtn')?.addEventListener('click', () => {
      progFilter = 'All';
      ACLC.store.setSearchQuery('');
      const gs = document.getElementById('globalSearch');
      if (gs) gs.value = '';
      render(container);
    });

    container.querySelectorAll('[data-course-sort]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sortState = ACLC.utils.nextSortState(sortState, btn.getAttribute('data-course-sort'));
        render(container);
      });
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
            <details class="pt-3 border-t border-[#E2E8F0]">
              <summary class="text-[12.5px] font-semibold text-[#0A1D42] cursor-pointer">Edit Course Details</summary>
              <form id="editCourseForm" class="mt-3 space-y-2.5 text-[12.5px]">
                <div>
                  <label class="block text-[#475569] mb-1">Course Title</label>
                  <input id="editCourseTitle" type="text" value="${esc(c.title)}" required class="w-full border border-[#CBD5E1] rounded-[6px] px-2.5 py-1.5 text-[#0F172A]" />
                </div>
                <div class="grid grid-cols-2 gap-2">
                  <div>
                    <label class="block text-[#475569] mb-1">Section</label>
                    <select id="editCourseSection" required class="w-full border border-[#CBD5E1] rounded-[6px] px-2.5 py-1.5 bg-white text-[#0F172A]">${buildSectionOptionsHtml(c.section)}</select>
                  </div>
                  <div>
                    <label class="block text-[#475569] mb-1">Room</label>
                    <input id="editCourseRoom" type="text" value="${esc(c.room)}" required class="w-full border border-[#CBD5E1] rounded-[6px] px-2.5 py-1.5 text-[#0F172A]" />
                  </div>
                </div>
                <div>
                  <label class="block text-[#475569] mb-1">Schedule</label>
                  <input id="editCourseSchedule" type="text" value="${esc(c.schedule)}" required class="w-full border border-[#CBD5E1] rounded-[6px] px-2.5 py-1.5 text-[#0F172A]" />
                </div>
                <div>
                  <label class="block text-[#475569] mb-1">Assigned Instructor</label>
                  <input id="editCourseInstructor" type="text" value="${esc(c.instructor)}" required class="w-full border border-[#CBD5E1] rounded-[6px] px-2.5 py-1.5 text-[#0F172A]" />
                </div>
                <div class="grid grid-cols-2 gap-2">
                  <div>
                    <label class="block text-[#475569] mb-1">Units</label>
                    <input id="editCourseUnits" type="number" min="1" max="12" value="${c.units}" required class="w-full border border-[#CBD5E1] rounded-[6px] px-2.5 py-1.5 tabular-nums text-[#0F172A]" />
                  </div>
                  <div>
                    <label class="block text-[#475569] mb-1">Capacity</label>
                    <input id="editCourseCapacity" type="number" min="1" value="${c.capacity}" required class="w-full border border-[#CBD5E1] rounded-[6px] px-2.5 py-1.5 tabular-nums text-[#0F172A]" />
                  </div>
                </div>
                <div class="flex items-center justify-between pt-2">
                  <button type="button" id="deleteCourseBtn" class="text-[12.5px] font-semibold text-[#DC2626] hover:underline">Delete Course</button>
                  <button type="submit" id="saveCourseBtn" class="btn-secondary opacity-60 cursor-default">Save Changes</button>
                </div>
              </form>
            </details>
          </div>
        `);
        const editCourseForm = document.getElementById('editCourseForm');
        const saveCourseBtn = document.getElementById('saveCourseBtn');
        const dirtyCourseCtl = ACLC.utils.bindDirtySave(editCourseForm, saveCourseBtn);
        editCourseForm?.addEventListener('submit', (e) => {
          e.preventDefault();
          ACLC.store.updateCourse(c.code, {
            title: document.getElementById('editCourseTitle').value.trim(),
            section: document.getElementById('editCourseSection').value.trim(),
            room: document.getElementById('editCourseRoom').value.trim(),
            schedule: document.getElementById('editCourseSchedule').value.trim(),
            instructor: document.getElementById('editCourseInstructor').value.trim(),
            units: Number(document.getElementById('editCourseUnits').value) || c.units,
            capacity: Math.max(1, Number(document.getElementById('editCourseCapacity').value) || c.capacity)
          });
          dirtyCourseCtl.reset();
          ACLC.motion.closeDrawer();
          ACLC.motion.showToast(`Updated ${c.code}`);
        });
        document.getElementById('deleteCourseBtn')?.addEventListener('click', () => {
          ACLC.motion.confirmDelete(`Are you sure you want to delete course ${c.code} (${c.section})?`, () => {
            ACLC.store.deleteCourse(c.code);
            ACLC.motion.closeDrawer();
            ACLC.motion.showToast(`Deleted ${c.code}`);
          });
        });
      });
    });

    ACLC.motion.animateRows(container.querySelector('#coursesTableBody'));
  }

  ACLC.panels = ACLC.panels || {};
  ACLC.panels['Courses & Sections'] = { render };
})(typeof window !== 'undefined' ? window : globalThis);
