/**
 * Payments & Tuition Ledger Panel
 */
(function (global) {
  'use strict';

  const ACLC = (global.ACLC = global.ACLC || {});

  function render(container) {
    const state = ACLC.store.getState();
    const esc = ACLC.utils.escapeHtml;
    const q = state.searchQuery.trim().toLowerCase();

    const filtered = state.payments.filter((p) =>
      !q || p.studentName.toLowerCase().includes(q) || p.orNumber.toLowerCase().includes(q) || p.studentId.toLowerCase().includes(q)
    );

    container.innerHTML = `
      <div class="space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 class="text-[22px] font-bold text-[#0A1D42] tracking-[-0.015em]">Tuition &amp; Payments</h2>
            <p class="text-[13px] text-[#64748B] tabular-nums">Outstanding campus balance: <strong class="text-[#0A1D42]">${ACLC.utils.formatPeso(state.kpis.outstandingBalance)}</strong></p>
          </div>
          <div class="flex items-center gap-2.5">
            <button type="button" data-export-sheet="Payments" class="btn-secondary">Export Excel</button>
            <button type="button" id="openRecordPaymentBtn" class="tactile-btn tactile-btn-primary">
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              <span>Record Payment</span>
            </button>
          </div>
        </div>

        <div class="bg-white rounded-[10px] shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
          ${filtered.length === 0 ? ACLC.utils.emptyCatHtml(
            state.payments.length === 0 ? 'No payment transactions recorded yet.' : 'No payment records match your search.',
            state.payments.length > 0 ? '<button type="button" id="paymentsClearBtn" class="btn-secondary">Clear search</button>' : ''
          ) : `
            <div class="overflow-x-auto">
              <table class="w-full border-collapse min-w-[660px] text-[13.5px]">
                <thead>
                  <tr class="bg-[#F1F5F9] border-b border-[#CBD5E1] text-[12.5px] font-bold text-[#0A1D42]">
                    <th class="text-left py-2.5 px-4">OR Number</th>
                    <th class="text-left py-2.5 px-4">Student</th>
                    <th class="text-left py-2.5 px-4">Fee Type</th>
                    <th class="text-left py-2.5 px-4">Date</th>
                    <th class="text-right py-2.5 px-4">Amount</th>
                    <th class="text-center py-2.5 px-4">Status</th>
                    <th class="text-right py-2.5 px-4">Action</th>
                  </tr>
                </thead>
                <tbody id="paymentsTableBody" class="divide-y divide-[#CBD5E1]/70">
                  ${filtered.map((p, idx) => `
                    <tr class="data-table-row h-[46px] ${idx % 2 === 0 ? 'bg-[#F8FAFC]' : 'bg-[#E2E8F0]'}">
                      <td class="py-2.5 px-4 font-bold text-[#0A1D42] tabular-nums">${esc(p.orNumber)}</td>
                      <td class="py-2.5 px-4 font-semibold text-[#0F172A]">${esc(p.studentName)}</td>
                      <td class="py-2.5 px-4 text-[#334155]">${esc(p.type)}</td>
                      <td class="py-2.5 px-4 tabular-nums text-[#334155]">${esc(p.date)}</td>
                      <td class="py-2.5 px-4 text-right font-bold tabular-nums text-[#0A1D42]">${ACLC.utils.formatPeso(p.amount)}</td>
                      <td class="py-2.5 px-4 text-center">
                        <span class="inline-block min-w-[78px] rounded-[4px] px-2.5 py-1 text-[12px] font-semibold ${p.status === 'Cleared' ? 'bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669]' : 'bg-[#FFF7ED] border border-[#FED7AA] text-[#EA580C]'}">${esc(p.status)}</span>
                      </td>
                      <td class="py-2.5 px-4 text-right">
                        <button type="button" data-delete-or="${esc(p.orNumber)}" class="text-[12.5px] font-semibold text-[#DC2626] hover:underline">Delete</button>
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

    container.querySelector('#paymentsClearBtn')?.addEventListener('click', () => {
      ACLC.store.setSearchQuery('');
      const gs = document.getElementById('globalSearch');
      if (gs) gs.value = '';
      render(container);
    });

    container.querySelectorAll('[data-delete-or]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const orNum = btn.getAttribute('data-delete-or');
        if (ACLC.store.deletePayment(orNum)) {
          ACLC.motion.showToast(`Deleted payment ${orNum}`);
          render(container);
        }
      });
    });

    container.querySelector('#openRecordPaymentBtn')?.addEventListener('click', () => {
      const students = ACLC.store.getState().students;
      ACLC.motion.openDrawer('Record Tuition Payment', `
        <form id="recordPaymentForm" class="space-y-4 text-[13.5px]">
          <div>
            <label for="payStudentSelect" class="block text-[12.5px] font-medium text-[#334155] mb-1">Student</label>
            <select id="payStudentSelect" class="w-full border border-[#E2E8F0] rounded-[6px] px-3 py-2 bg-white text-[#0F172A]">
              ${students.map((s) => `<option value="${esc(s.id)}" data-name="${esc(s.name)}">${esc(s.name)} (${esc(s.id)})</option>`).join('')}
            </select>
          </div>
          <div>
            <label for="payTypeSelect" class="block text-[12.5px] font-medium text-[#334155] mb-1">Payment Type</label>
            <select id="payTypeSelect" class="w-full border border-[#E2E8F0] rounded-[6px] px-3 py-2 bg-white text-[#0F172A]">
              ${(ACLC.store.getState().settings.paymentTypes || ['Tuition Downpayment', 'Full Semester Tuition', 'Miscellaneous Fee', 'Lab & Library Fee']).map((pt) => `
                <option value="${esc(pt)}">${esc(pt)}</option>
              `).join('')}
            </select>
          </div>
          <div>
            <label for="payAmountInput" class="block text-[12.5px] font-medium text-[#334155] mb-1">Amount (PHP)</label>
            <input id="payAmountInput" type="number" min="100" step="50" required placeholder="5000" class="w-full border border-[#E2E8F0] rounded-[6px] px-3 py-2 tabular-nums text-[#0F172A]" />
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" id="cancelPayBtn" class="btn-secondary">Cancel</button>
            <button type="submit" class="tactile-btn tactile-btn-primary">Confirm Payment</button>
          </div>
        </form>
      `);

      document.getElementById('cancelPayBtn')?.addEventListener('click', () => ACLC.motion.closeDrawer());
      document.getElementById('recordPaymentForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const sel = document.getElementById('payStudentSelect');
        const opt = sel.options[sel.selectedIndex];
        const studentId = sel.value;
        const studentName = opt.getAttribute('data-name');
        const type = document.getElementById('payTypeSelect').value;
        const amount = document.getElementById('payAmountInput').value;

        const payment = await ACLC.api.recordPayment({ studentId, studentName, type, amount });
        if (payment) {
          ACLC.motion.closeDrawer();
          ACLC.motion.showToast(`Recorded ${payment.orNumber} (${ACLC.utils.formatPeso(payment.amount)})`);
          render(container);
        }
      });
    });

    ACLC.motion.animateRows(container.querySelector('#paymentsTableBody'));
  }

  ACLC.panels = ACLC.panels || {};
  ACLC.panels.Payments = { render };
})(typeof window !== 'undefined' ? window : globalThis);
