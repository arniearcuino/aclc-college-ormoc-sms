/**
 * System Settings Panel
 * Uses Progressive Disclosure accordions; keeps backend/env internals invisible.
 */
(function (global) {
  'use strict';

  const ACLC = (global.ACLC = global.ACLC || {});

  function render(container) {
    const { settings } = ACLC.store.getState();
    const esc = ACLC.utils.escapeHtml;

    container.innerHTML = `
      <form id="settingsForm" class="space-y-5 max-w-[720px]">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 class="text-[22px] font-bold text-[#0A1D42] tracking-[-0.015em]">Registrar Settings</h2>
            <p class="text-[13px] text-[#64748B]">Academic term and notification preferences</p>
          </div>
          <button type="submit" class="tactile-btn tactile-btn-primary">Save Settings</button>
        </div>

        <div class="bg-white border border-[#E5E9F0] rounded-[10px] divide-y divide-[#E2E8F0] shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <details class="aclc-accordion p-5" open>
            <summary class="flex items-center justify-between font-bold text-[15px] text-[#0A1D42]">
              <span>Active Academic Term</span>
              <svg class="accordion-chevron w-4 h-4 text-[#64748B]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg>
            </summary>
            <div class="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13.5px]">
              <div>
                <label for="setAcademicYear" class="block text-[12.5px] font-medium text-[#334155] mb-1">Academic Year</label>
                <select id="setAcademicYear" class="w-full border border-[#E2E8F0] rounded-[6px] px-3 py-2 bg-white text-[#0F172A]">
                  ${['2025-2026', '2024-2025', '2023-2024', '2022-2023', '2021-2022'].map((ay) => `
                    <option value="${ay}" ${settings.academicYear === ay ? 'selected' : ''}>${ay.replace('-', '–')}</option>
                  `).join('')}
                </select>
              </div>
              <div>
                <label for="setSemester" class="block text-[12.5px] font-medium text-[#334155] mb-1">Semester</label>
                <select id="setSemester" class="w-full border border-[#E2E8F0] rounded-[6px] px-3 py-2 bg-white text-[#0F172A]">
                  <option value="1st Semester" ${settings.semester === '1st Semester' ? 'selected' : ''}>1st Semester</option>
                  <option value="2nd Semester" ${settings.semester === '2nd Semester' ? 'selected' : ''}>2nd Semester</option>
                  <option value="Summer" ${settings.semester === 'Summer' ? 'selected' : ''}>Summer</option>
                </select>
              </div>
            </div>
          </details>

          <details class="aclc-accordion p-5">
            <summary class="flex items-center justify-between font-bold text-[15px] text-[#0A1D42]">
              <span>Programs &amp; Payment Types</span>
              <svg class="accordion-chevron w-4 h-4 text-[#64748B]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg>
            </summary>
            <div class="mt-4 space-y-5 text-[13.5px]">
              <div>
                <label for="newProgramInput" class="block text-[12.5px] font-medium text-[#334155] mb-1.5">Academic Programs</label>
                <div class="flex flex-wrap gap-2 mb-2.5">
                  ${(settings.programs || []).map((p) => `
                    <span class="inline-flex items-center gap-1.5 bg-[#F1F5F9] border border-[#CBD5E1] rounded-[6px] px-2.5 py-1 text-[12.5px] font-semibold text-[#0A1D42]">
                      ${esc(p)}
                      <button type="button" data-remove-program="${esc(p)}" class="text-[#64748B] hover:text-[#DC2626]" aria-label="Remove ${esc(p)}">&times;</button>
                    </span>
                  `).join('')}
                </div>
                <div class="flex gap-2">
                  <input id="newProgramInput" type="text" placeholder="e.g., BSCS" class="flex-1 border border-[#E2E8F0] rounded-[6px] px-3 py-1.5 uppercase text-[#0F172A]" />
                  <button type="button" id="addProgramBtn" class="btn-secondary">Add Program</button>
                </div>
              </div>

              <div class="pt-3 border-t border-[#E2E8F0]">
                <label for="newPaymentTypeInput" class="block text-[12.5px] font-medium text-[#334155] mb-1.5">Payment Types</label>
                <div class="flex flex-wrap gap-2 mb-2.5">
                  ${(settings.paymentTypes || []).map((pt) => `
                    <span class="inline-flex items-center gap-1.5 bg-[#F1F5F9] border border-[#CBD5E1] rounded-[6px] px-2.5 py-1 text-[12.5px] font-medium text-[#0F172A]">
                      ${esc(pt)}
                      <button type="button" data-remove-paytype="${esc(pt)}" class="text-[#64748B] hover:text-[#DC2626]" aria-label="Remove ${esc(pt)}">&times;</button>
                    </span>
                  `).join('')}
                </div>
                <div class="flex gap-2">
                  <input id="newPaymentTypeInput" type="text" placeholder="e.g., Graduation Fee" class="flex-1 border border-[#E2E8F0] rounded-[6px] px-3 py-1.5 text-[#0F172A]" />
                  <button type="button" id="addPaymentTypeBtn" class="btn-secondary">Add Payment Type</button>
                </div>
              </div>
            </div>
          </details>

          <details class="aclc-accordion p-5">
            <summary class="flex items-center justify-between font-bold text-[15px] text-[#0A1D42]">
              <span>Workflow &amp; Alerts</span>
              <svg class="accordion-chevron w-4 h-4 text-[#64748B]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg>
            </summary>
            <div class="mt-4 space-y-3 text-[13.5px]">
              <label class="flex items-center justify-between gap-3 cursor-pointer">
                <span class="text-[#334155]">Email alerts for new applications</span>
                <input id="setEmailAlerts" type="checkbox" ${settings.emailAlerts ? 'checked' : ''} class="w-4 h-4 accent-[#0A1D42]" />
              </label>
              <label class="flex items-center justify-between gap-3 cursor-pointer">
                <span class="text-[#334155]">Auto-approve cleared transferees</span>
                <input id="setAutoApprove" type="checkbox" ${settings.autoApproveCleared ? 'checked' : ''} class="w-4 h-4 accent-[#0A1D42]" />
              </label>
              <div>
                <label for="setGraceDays" class="block text-[12.5px] font-medium text-[#334155] mb-1">Tuition Grace Period (Days)</label>
                <input id="setGraceDays" type="number" min="0" max="60" value="${esc(settings.lateFeeGraceDays)}" class="w-32 border border-[#E2E8F0] rounded-[6px] px-3 py-1.5 tabular-nums" />
              </div>
            </div>
          </details>
        </div>
      </form>
    `;

    container.querySelector('#addProgramBtn')?.addEventListener('click', () => {
      const inp = container.querySelector('#newProgramInput');
      if (inp && ACLC.store.addProgram(inp.value)) {
        ACLC.motion.showToast(`Added program ${inp.value.trim().toUpperCase()}`);
      }
    });
    container.querySelectorAll('[data-remove-program]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ACLC.store.removeProgram(btn.getAttribute('data-remove-program'));
      });
    });

    container.querySelector('#addPaymentTypeBtn')?.addEventListener('click', () => {
      const inp = container.querySelector('#newPaymentTypeInput');
      if (inp && ACLC.store.addPaymentType(inp.value)) {
        ACLC.motion.showToast(`Added payment type ${inp.value.trim()}`);
      }
    });
    container.querySelectorAll('[data-remove-paytype]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ACLC.store.removePaymentType(btn.getAttribute('data-remove-paytype'));
      });
    });

    container.querySelector('#settingsForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      ACLC.store.updateSettings({
        academicYear: document.getElementById('setAcademicYear').value,
        semester: document.getElementById('setSemester').value,
        emailAlerts: document.getElementById('setEmailAlerts').checked,
        autoApproveCleared: document.getElementById('setAutoApprove').checked,
        lateFeeGraceDays: Number(document.getElementById('setGraceDays').value) || 15
      });
      ACLC.motion.showToast('Registrar settings saved');
    });
  }

  ACLC.panels = ACLC.panels || {};
  ACLC.panels.Settings = { render };
})(typeof window !== 'undefined' ? window : globalThis);
