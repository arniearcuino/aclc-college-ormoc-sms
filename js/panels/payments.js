/**
 * Payments & Tuition Ledger Panel
 */
(function (global) {
  'use strict';

  const ACLC = (global.ACLC = global.ACLC || {});
  let sortState = { key: null, step: 0 };

  function render(container) {
    const state = ACLC.store.getState();
    const esc = ACLC.utils.escapeHtml;
    const q = state.searchQuery.trim().toLowerCase();

    const activePeriod = (state.settings && state.settings.examPeriod) || 'Prelim';
    const paidOrRecordedSids = new Set(state.payments.map((p) => p.studentId));
    const missingStudents = state.students
      .filter((s) => !paidOrRecordedSids.has(s.id))
      .map((s) => ({
        orNumber: '—',
        studentId: s.id,
        studentName: s.name,
        type: `${activePeriod} Tuition Fee`,
        examPeriod: activePeriod,
        date: '—',
        amount: 0,
        status: 'Not Paid',
        isPlaceholder: true
      }));

    const combined = [...state.payments, ...missingStudents];
    const filtered = ACLC.utils.sortByState(combined.filter((p) =>
      !q || p.studentName.toLowerCase().includes(q) || p.orNumber.toLowerCase().includes(q) || p.studentId.toLowerCase().includes(q)
    ), sortState, ['amount']);

    container.innerHTML = `
      <div class="space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 class="text-[22px] font-bold text-[#0A1D42] tracking-[-0.015em]">Tuition &amp; Payments</h2>
            <p class="text-[13px] text-[#64748B] tabular-nums">Outstanding campus balance: <strong class="text-[#0A1D42]">${ACLC.utils.formatPeso(state.kpis.outstandingBalance)}</strong></p>
          </div>
          <button type="button" data-export-sheet="Payments" class="btn-secondary">Export Excel</button>
        </div>

        <div class="bg-white rounded-[10px] shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
          ${filtered.length === 0 ? ACLC.utils.emptyCatHtml(
            combined.length === 0 ? 'No payment transactions or students recorded yet.' : 'No payment records match your search.',
            combined.length > 0 ? '<button type="button" id="paymentsClearBtn" class="btn-secondary">Clear search</button>' : ''
          ) : `
            <div class="overflow-x-auto">
              <table class="w-full border-collapse min-w-[660px] text-[13.5px]">
                <thead>
                  <tr class="bg-[#F1F5F9] border-b border-[#CBD5E1] text-[12.5px] font-bold text-[#0A1D42]">
                    <th class="text-left py-2.5 px-4"><button type="button" data-pay-sort="orNumber" class="hover:text-[#2563EB] cursor-pointer">OR Number${ACLC.utils.sortArrow(sortState, 'orNumber')}</button></th>
                    <th class="text-left py-2.5 px-4"><button type="button" data-pay-sort="studentName" class="hover:text-[#2563EB] cursor-pointer">Student${ACLC.utils.sortArrow(sortState, 'studentName')}</button></th>
                    <th class="text-left py-2.5 px-4"><button type="button" data-pay-sort="type" class="hover:text-[#2563EB] cursor-pointer">Fee Type${ACLC.utils.sortArrow(sortState, 'type')}</button></th>
                    <th class="text-left py-2.5 px-4"><button type="button" data-pay-sort="examPeriod" class="hover:text-[#2563EB] cursor-pointer">Exam Period${ACLC.utils.sortArrow(sortState, 'examPeriod')}</button></th>
                    <th class="text-left py-2.5 px-4"><button type="button" data-pay-sort="date" class="hover:text-[#2563EB] cursor-pointer">Date${ACLC.utils.sortArrow(sortState, 'date')}</button></th>
                    <th class="text-right py-2.5 px-4"><button type="button" data-pay-sort="amount" class="hover:text-[#2563EB] cursor-pointer">Amount${ACLC.utils.sortArrow(sortState, 'amount')}</button></th>
                    <th class="text-center py-2.5 px-4"><button type="button" data-pay-sort="status" class="hover:text-[#2563EB] cursor-pointer">Status${ACLC.utils.sortArrow(sortState, 'status')}</button></th>
                    <th class="text-right py-2.5 px-4">Action</th>
                  </tr>
                </thead>
                <tbody id="paymentsTableBody" class="divide-y divide-[#CBD5E1]/70">
                  ${filtered.map((p, idx) => `
                    <tr class="data-table-row h-[46px] ${idx % 2 === 0 ? 'bg-[#F8FAFC]' : 'bg-[#E2E8F0]'}">
                      <td class="py-2.5 px-4 font-bold text-[#0A1D42] tabular-nums">${esc(p.orNumber)}</td>
                      <td class="py-2.5 px-4 font-semibold text-[#0F172A]">${esc(p.studentName)}</td>
                      <td class="py-2.5 px-4 text-[#334155]">${esc(p.type)}</td>
                      <td class="py-2.5 px-4 text-[#1E293B] font-medium">${esc(p.examPeriod || (String(p.type || '').toLowerCase().includes('full semester') ? 'Full Semester' : 'Prelim'))}</td>
                      <td class="py-2.5 px-4 tabular-nums text-[#334155]">${esc(p.date)}</td>
                      <td class="py-2.5 px-4 text-right font-bold tabular-nums text-[#0A1D42]">${p.isPlaceholder ? '—' : ACLC.utils.formatPeso(p.amount)}</td>
                      <td class="py-2.5 px-4 text-center">
                        ${p.isPlaceholder
                          ? '<span class="inline-block min-w-[78px] rounded-[4px] px-2.5 py-1 text-[12px] font-semibold bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626]">Not Paid</span>'
                          : `<select data-pay-status-or="${esc(p.orNumber)}" aria-label="Payment status for ${esc(p.orNumber)}" class="rounded-[4px] px-2 py-1 text-[12px] font-semibold cursor-pointer ${p.status === 'Cleared' ? 'bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669]' : 'bg-[#FFF7ED] border border-[#FED7AA] text-[#EA580C]'}">
                              <option value="Cleared" ${p.status === 'Cleared' ? 'selected' : ''}>Cleared</option>
                              <option value="Pending" ${p.status === 'Pending' ? 'selected' : ''}>Pending</option>
                            </select>`
                        }
                      </td>
                      <td class="py-2.5 px-4 text-right">
                        ${p.isPlaceholder
                          ? `<button type="button" data-record-for="${esc(p.studentId)}" class="text-[12.5px] font-semibold text-[#2563EB] hover:underline">Record</button>`
                          : `<button type="button" data-edit-or="${esc(p.orNumber)}" class="text-[12.5px] font-semibold text-[#2563EB] hover:underline">Record</button>`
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

    container.querySelector('#paymentsClearBtn')?.addEventListener('click', () => {
      ACLC.store.setSearchQuery('');
      const gs = document.getElementById('globalSearch');
      if (gs) gs.value = '';
      render(container);
    });

    container.querySelectorAll('[data-pay-sort]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sortState = ACLC.utils.nextSortState(sortState, btn.getAttribute('data-pay-sort'));
        render(container);
      });
    });

    container.querySelectorAll('[data-pay-status-or]').forEach((sel) => {
      sel.addEventListener('change', () => {
        const orNum = sel.getAttribute('data-pay-status-or');
        const nextStatus = sel.value;
        if (ACLC.store.updatePaymentStatus(orNum, nextStatus)) {
          ACLC.motion.showToast(`${orNum} marked as ${nextStatus}`);
          render(container);
        }
      });
    });

    container.querySelectorAll('[data-edit-or]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const orNum = btn.getAttribute('data-edit-or');
        const rec = ACLC.store.getState().payments.find((x) => x.orNumber === orNum);
        if (!rec) return;
        const payTypes = ACLC.store.getState().settings.paymentTypes || ['Tuition Downpayment', 'Full Semester Tuition', 'Miscellaneous Fee', 'Lab & Library Fee'];
        const periods = ['Prelim', 'Midterm', 'Pre-Final', 'Final', 'Full Semester'];

        ACLC.motion.openDrawer(`Edit Payment (${rec.orNumber})`, `
          <form id="editPaymentForm" class="space-y-4 text-[13.5px]">
            <div class="pb-3 border-b border-[#E2E8F0]">
              <div class="text-[17px] font-bold text-[#0A1D42]">${esc(rec.studentName)}</div>
              <div class="text-[12.5px] text-[#64748B] tabular-nums">${esc(rec.studentId)} · ${esc(rec.orNumber)} · ${esc(rec.date)}</div>
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label for="editPayType" class="block text-[12.5px] font-medium text-[#334155] mb-1">Fee Type</label>
                <select id="editPayType" class="w-full border border-[#E2E8F0] rounded-[6px] px-3 py-2 bg-white text-[#0F172A]">
                  ${Array.from(new Set([rec.type, ...payTypes])).map((pt) => `<option value="${esc(pt)}" ${rec.type === pt ? 'selected' : ''}>${esc(pt)}</option>`).join('')}
                </select>
              </div>
              <div>
                <label for="editPayPeriod" class="block text-[12.5px] font-medium text-[#334155] mb-1">Exam Period</label>
                <select id="editPayPeriod" class="w-full border border-[#E2E8F0] rounded-[6px] px-3 py-2 bg-white text-[#0F172A]">
                  ${periods.map((ep) => `<option value="${ep}" ${(rec.examPeriod || 'Prelim') === ep ? 'selected' : ''}>${ep}</option>`).join('')}
                </select>
              </div>
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label for="editPayAmount" class="block text-[12.5px] font-medium text-[#334155] mb-1">Amount (₱)</label>
                <input id="editPayAmount" type="number" min="1" step="0.01" required value="${rec.amount}" class="w-full border border-[#E2E8F0] rounded-[6px] px-3 py-2 tabular-nums text-[#0F172A]" />
              </div>
              <div>
                <label for="editPayStatus" class="block text-[12.5px] font-medium text-[#334155] mb-1">Status</label>
                <select id="editPayStatus" class="w-full border border-[#E2E8F0] rounded-[6px] px-3 py-2 bg-white text-[#0F172A]">
                  <option value="Cleared" ${rec.status === 'Cleared' ? 'selected' : ''}>Cleared</option>
                  <option value="Pending" ${rec.status === 'Pending' ? 'selected' : ''}>Pending</option>
                </select>
              </div>
            </div>
            <div class="flex items-center justify-between gap-2 pt-2">
              <button type="button" id="deletePaymentDrawerBtn" class="text-[12.5px] font-semibold text-[#DC2626] hover:underline">Delete</button>
              <div class="flex gap-2">
                <button type="button" id="cancelEditPayBtn" class="btn-secondary">Cancel</button>
                <button type="submit" id="saveEditPayBtn" class="btn-secondary opacity-60 cursor-default">Save Changes</button>
              </div>
            </div>
          </form>
        `);

        const editForm = document.getElementById('editPaymentForm');
        const saveBtn = document.getElementById('saveEditPayBtn');
        const dirtyCtl = ACLC.utils.bindDirtySave(editForm, saveBtn);

        document.getElementById('cancelEditPayBtn')?.addEventListener('click', () => ACLC.motion.closeDrawer());
        document.getElementById('deletePaymentDrawerBtn')?.addEventListener('click', () => {
          ACLC.motion.confirmDelete(`Are you sure you want to delete payment receipt ${orNum}?`, () => {
            if (ACLC.store.deletePayment(orNum)) {
              ACLC.motion.closeDrawer();
              ACLC.motion.showToast(`Deleted payment ${orNum}`);
              render(container);
            }
          });
        });
        editForm?.addEventListener('submit', (e) => {
          e.preventDefault();
          const ok = ACLC.store.updatePayment(orNum, {
            type: document.getElementById('editPayType').value,
            examPeriod: document.getElementById('editPayPeriod').value,
            amount: document.getElementById('editPayAmount').value,
            status: document.getElementById('editPayStatus').value
          });
          if (ok) {
            dirtyCtl.reset();
            ACLC.motion.closeDrawer();
            ACLC.motion.showToast(`Updated payment ${orNum}`);
            render(container);
          } else {
            ACLC.motion.showToast('Enter a valid amount greater than 0');
          }
        });
      });
    });

    function openRecordDrawer(preselectedSid) {
      const students = ACLC.store.getState().students;
      const lockedStudent = preselectedSid ? students.find((s) => s.id === preselectedSid) : null;
      ACLC.motion.openDrawer('Record Tuition Payment', `
        <form id="recordPaymentForm" class="space-y-4 text-[13.5px]">
          <div>
            <label for="payStudentSelect" class="block text-[12.5px] font-medium text-[#334155] mb-1">Student</label>
            ${lockedStudent ? `
              <div class="w-full border border-[#CBD5E1] bg-[#F1F5F9] rounded-[6px] px-3 py-2 text-[#0A1D42] font-semibold">
                ${esc(lockedStudent.name)} (${esc(lockedStudent.id)})
              </div>
              <input id="payStudentIdLocked" type="hidden" value="${esc(lockedStudent.id)}" data-name="${esc(lockedStudent.name)}" />
            ` : `
              <select id="payStudentSelect" class="w-full border border-[#E2E8F0] rounded-[6px] px-3 py-2 bg-white text-[#0F172A]">
                ${students.map((s) => `<option value="${esc(s.id)}" data-name="${esc(s.name)}">${esc(s.name)} (${esc(s.id)})</option>`).join('')}
              </select>
            `}
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label for="payTypeSelect" class="block text-[12.5px] font-medium text-[#334155] mb-1">Payment Type</label>
              <select id="payTypeSelect" class="w-full border border-[#E2E8F0] rounded-[6px] px-3 py-2 bg-white text-[#0F172A]">
                ${(ACLC.store.getState().settings.paymentTypes || ['Tuition Downpayment', 'Full Semester Tuition', 'Miscellaneous Fee', 'Lab & Library Fee']).map((pt) => `
                  <option value="${esc(pt)}">${esc(pt)}</option>
                `).join('')}
              </select>
            </div>
            <div>
              <label for="payPeriodSelect" class="block text-[12.5px] font-medium text-[#334155] mb-1">Exam Period</label>
              <select id="payPeriodSelect" class="w-full border border-[#E2E8F0] rounded-[6px] px-3 py-2 bg-white text-[#0F172A]">
                ${['Prelim', 'Midterm', 'Pre-Final', 'Final', 'Full Semester'].map((ep) => `
                  <option value="${ep}" ${(ACLC.store.getState().settings.examPeriod || 'Prelim') === ep ? 'selected' : ''}>${ep}</option>
                `).join('')}
              </select>
            </div>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label for="payAmountInput" class="block text-[12.5px] font-medium text-[#334155] mb-1">Amount (PHP)</label>
              <input id="payAmountInput" type="number" min="100" step="50" required placeholder="5000" class="w-full border border-[#E2E8F0] rounded-[6px] px-3 py-2 tabular-nums text-[#0F172A]" />
            </div>
            <div>
              <label for="payStatusSelect" class="block text-[12.5px] font-medium text-[#334155] mb-1">Status</label>
              <select id="payStatusSelect" class="w-full border border-[#E2E8F0] rounded-[6px] px-3 py-2 bg-white text-[#0F172A]">
                <option value="Cleared">Cleared</option>
                <option value="Pending">Pending</option>
              </select>
            </div>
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
        const lockedInp = document.getElementById('payStudentIdLocked');
        let studentId, studentName;
        if (lockedInp) {
          studentId = lockedInp.value;
          studentName = lockedInp.getAttribute('data-name');
        } else {
          const sel = document.getElementById('payStudentSelect');
          const opt = sel.options[sel.selectedIndex];
          studentId = sel.value;
          studentName = opt.getAttribute('data-name');
        }
        const type = document.getElementById('payTypeSelect').value;
        const examPeriod = document.getElementById('payPeriodSelect').value;
        const amount = document.getElementById('payAmountInput').value;
        const status = document.getElementById('payStatusSelect').value;

        const payment = await ACLC.api.recordPayment({ studentId, studentName, type, examPeriod, amount, status });
        if (payment) {
          ACLC.motion.closeDrawer();
          ACLC.motion.showToast(`Recorded ${payment.orNumber} (${ACLC.utils.formatPeso(payment.amount)})`);
          render(container);
        }
      });
    }

    container.querySelectorAll('[data-record-for]').forEach((btn) => {
      btn.addEventListener('click', () => openRecordDrawer(btn.getAttribute('data-record-for')));
    });

    ACLC.motion.animateRows(container.querySelector('#paymentsTableBody'));
  }

  ACLC.panels = ACLC.panels || {};
  ACLC.panels.Payments = { render };
})(typeof window !== 'undefined' ? window : globalThis);
