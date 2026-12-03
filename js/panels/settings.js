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
          <button type="submit" id="saveSettingsBtn" class="btn-secondary opacity-60 cursor-default">Save Settings</button>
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
              <div>
                <label for="setExamPeriod" class="block text-[12.5px] font-medium text-[#334155] mb-1">Active Exam / Billing Period</label>
                <select id="setExamPeriod" class="w-full border border-[#E2E8F0] rounded-[6px] px-3 py-2 bg-white text-[#0F172A]">
                  ${['Prelim', 'Midterm', 'Pre-Final', 'Final'].map((ep) => `
                    <option value="${ep}" ${(settings.examPeriod || 'Prelim') === ep ? 'selected' : ''}>${ep}</option>
                  `).join('')}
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
                <div class="flex gap-2" data-ignore-dirty>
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
                <div class="flex gap-2" data-ignore-dirty>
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
              <label class="flex items-center justify-between gap-3 cursor-pointer">
                <span class="text-[#334155]">Auto-lock attendance after marking</span>
                <input id="setAutoLockAtt" type="checkbox" ${settings.autoLockAttendance !== false ? 'checked' : ''} class="w-4 h-4 accent-[#0A1D42]" />
              </label>
              <div>
                <label for="setGraceDays" class="block text-[12.5px] font-medium text-[#334155] mb-1">Tuition Grace Period (Days)</label>
                <input id="setGraceDays" type="number" min="0" max="60" value="${esc(settings.lateFeeGraceDays)}" class="w-32 border border-[#E2E8F0] rounded-[6px] px-3 py-1.5 tabular-nums" />
              </div>
              <div class="pt-3 border-t border-[#E2E8F0]">
                <div class="text-[12.5px] font-medium text-[#334155] mb-2">Campus Banner Time Simulation (Debug)</div>
                <div class="segmented-tabs flex-wrap" role="group" aria-label="Simulate time of day">
                  ${[
                    ['auto', 'Auto'],
                    ['morning', 'Morning'],
                    ['noon', 'Noon'],
                    ['afternoon', 'Afternoon'],
                    ['night', 'Night'],
                    ['holiday', 'Holiday']
                  ].map(([val, lbl]) => `
                    <button type="button" data-sim-time="${val}" class="segmented-tab ${(ACLC.simulatedTimeMode || 'auto') === val ? 'is-active' : ''}">${lbl}</button>
                  `).join('')}
                </div>
              </div>
            </div>
          </details>
        </div>
      </form>

      <div class="mt-5 max-w-[720px] bg-white border border-[#FECACA] rounded-[10px] shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
        <details class="aclc-accordion p-5 bg-[#FEF2F2]/70">
          <summary class="flex items-center justify-between font-bold text-[15px] text-[#DC2626]">
            <span>Danger Zone</span>
            <svg class="accordion-chevron w-4 h-4 text-[#DC2626]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg>
          </summary>
          <form id="dangerZoneForm" class="mt-4 space-y-3.5 text-[13.5px]">
            <div class="bg-[#FEE2E2] border border-[#FECACA] rounded-[8px] px-3.5 py-2.5 text-[12.5px] text-[#991B1B]">
              <strong>Clear to Clean Slate:</strong> Permanently removes all students, applications, courses, faculty, attendance, grades, payments, and calendar events, resetting the dashboard to 0 records.
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label for="dangerAdminEmail" class="block text-[12px] font-semibold text-[#991B1B] mb-1">Admin Email</label>
                <input id="dangerAdminEmail" type="email" autocomplete="off" placeholder="registrar@aclc-ormoc.edu.ph" class="w-full border border-[#FCA5A5] bg-white rounded-[6px] px-3 py-1.5 text-[#0F172A]" />
              </div>
              <div>
                <label for="dangerAdminPassword" class="block text-[12px] font-semibold text-[#991B1B] mb-1">Admin Password</label>
                <input id="dangerAdminPassword" type="password" autocomplete="off" placeholder="Enter admin password" class="w-full border border-[#FCA5A5] bg-white rounded-[6px] px-3 py-1.5 text-[#0F172A]" />
              </div>
            </div>
            <p id="dangerZoneError" class="hidden text-[12px] font-semibold text-[#DC2626]"></p>
            <div class="flex justify-end">
              <button type="submit" id="clearCleanSlateBtn" class="bg-[#DC2626] hover:bg-[#B91C1C] text-white font-semibold text-[13px] px-4 py-2 rounded-[6px] transition-colors cursor-pointer">
                Clear to Clean Slate
              </button>
            </div>
          </form>
        </details>
      </div>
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

    container.querySelectorAll('[data-sim-time]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.getAttribute('data-sim-time') || 'auto';
        if (typeof ACLC.applySimulatedTime === 'function') {
          ACLC.applySimulatedTime(mode);
        }
        render(container);
        ACLC.motion.showToast(`Simulated time: ${btn.textContent.trim()}`);
      });
    });

    const settingsForm = container.querySelector('#settingsForm');
    const saveSettingsBtn = container.querySelector('#saveSettingsBtn');
    const dirtySettingsCtl = ACLC.utils.bindDirtySave(settingsForm, saveSettingsBtn);

    settingsForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      ACLC.store.updateSettings({
        academicYear: document.getElementById('setAcademicYear').value,
        semester: document.getElementById('setSemester').value,
        examPeriod: document.getElementById('setExamPeriod').value,
        emailAlerts: document.getElementById('setEmailAlerts').checked,
        autoApproveCleared: document.getElementById('setAutoApprove').checked,
        autoLockAttendance: document.getElementById('setAutoLockAtt').checked,
        lateFeeGraceDays: Number(document.getElementById('setGraceDays').value) || 15
      });
      dirtySettingsCtl.reset();
      ACLC.motion.showToast('Registrar settings saved');
    });

    container.querySelector('#dangerZoneForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const emailEl = document.getElementById('dangerAdminEmail');
      const passEl = document.getElementById('dangerAdminPassword');
      const errEl = document.getElementById('dangerZoneError');
      const email = (emailEl?.value || '').trim().toLowerCase();
      const pass = (passEl?.value || '').trim();
      const showErr = (msg) => {
        if (errEl) { errEl.textContent = msg; errEl.classList.remove('hidden'); }
        ACLC.motion.showToast(msg);
      };
      if (errEl) errEl.classList.add('hidden');

      if (!email || !pass) {
        showErr('Please enter both your admin email and password.');
        return;
      }

      const activeUser = (typeof global.sessionStorage !== 'undefined' && global.sessionStorage.getItem('aclc_registrar_user')) || '';
      if (activeUser && email !== activeUser.toLowerCase()) {
        showErr('Admin email does not match the signed-in registrar account.');
        return;
      }

      if (ACLC.env && ACLC.env.hasSupabaseAuth && ACLC.env.hasSupabaseAuth()) {
        try {
          const res = await fetch(`${ACLC.env.SUPABASE_URL}/auth/v1/token?grant_type=password`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', apikey: ACLC.env.SUPABASE_ANON_KEY },
            body: JSON.stringify({ email, password: pass })
          });
          if (!res.ok) { showErr('Invalid admin email or password.'); return; }
        } catch (_) {
          showErr('Unable to verify admin credentials.');
          return;
        }
      } else if (ACLC.env && ACLC.env.AUTH_ENDPOINT) {
        try {
          const res = await fetch(ACLC.env.AUTH_ENDPOINT, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: email, password: pass })
          });
          if (!res.ok) { showErr('Invalid admin email or password.'); return; }
        } catch (_) {
          showErr('Unable to verify admin credentials.');
          return;
        }
      } else {
        const storedSig = typeof global.sessionStorage !== 'undefined' ? global.sessionStorage.getItem('aclc_registrar_pass_sig') : '';
        if (storedSig) {
          let h = 2166136261;
          for (let i = 0; i < pass.length; i++) { h ^= pass.charCodeAt(i); h = Math.imul(h, 16777619); }
          if ((h >>> 0).toString(16) !== storedSig) {
            showErr('Invalid admin password.');
            return;
          }
        }
      }

      ACLC.store.clearAllToCleanSlate();
      if (emailEl) emailEl.value = '';
      if (passEl) passEl.value = '';
      render(container);
      ACLC.motion.showToast('System cleared to clean slate');
    });
  }

  ACLC.panels = ACLC.panels || {};
  ACLC.panels.Settings = { render };
})(typeof window !== 'undefined' ? window : globalThis);
