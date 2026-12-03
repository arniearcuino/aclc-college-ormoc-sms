/**
 * Reports Center Panel
 * Supports branded Excel export, pre-import review, duplicate protection, and 1-click revert.
 */
(function (global) {
  'use strict';

  const ACLC = (global.ACLC = global.ACLC || {});
  let pendingPreview = null;

  function render(container) {
    const state = ACLC.store.getState();
    const esc = ACLC.utils.escapeHtml;
    const lastImport = ACLC._lastImportResult;
    const importParts = lastImport && lastImport.counts
      ? Object.entries(lastImport.counts).map(([k, v]) => `${k}: +${v}`)
      : [];
    const importTotal = lastImport ? (lastImport.totalAdded || 0) : 0;
    const skippedTotal = lastImport ? (lastImport.totalSkipped || 0) : 0;
    const canRevert = ACLC.store.canRevertImport && ACLC.store.canRevertImport();

    const previewHtml = pendingPreview ? `
      <div id="reportsImportPreview" class="bg-white border border-[#CBD5E1] rounded-[10px] p-4 space-y-3 shadow-sm">
        <div class="flex items-center justify-between gap-3">
          <div>
            <h3 class="text-[14.5px] font-bold text-[#0A1D42]">Review Excel Import: ${esc(pendingPreview.fileName)}</h3>
            <p class="text-[12.5px] text-[#64748B]">${pendingPreview.totalNew} new records to add · ${pendingPreview.totalDuplicates} existing duplicates skipped</p>
          </div>
          <button type="button" id="cancelImportPreviewBtn" class="text-[#64748B] hover:text-[#0A1D42] p-1" aria-label="Cancel review">&times;</button>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[12.5px]">
          ${Object.entries(pendingPreview.summary).map(([tbl, info]) => `
            <div class="bg-[#F8FAFC] rounded-[6px] px-3 py-2">
              <div class="font-semibold text-[#0A1D42] capitalize">${esc(tbl)}</div>
              <div class="text-[#059669] font-medium">+${info.newCount} new</div>
              ${info.dupCount > 0 ? `<div class="text-[#64748B] text-[11.5px]">${info.dupCount} skipped</div>` : ''}
            </div>
          `).join('')}
        </div>
        <div class="flex items-center justify-end gap-2 pt-1">
          <button type="button" id="cancelImportBtn" class="btn-secondary">Cancel</button>
          <button type="button" id="confirmImportBtn" class="tactile-btn tactile-btn-primary" ${pendingPreview.totalNew === 0 ? 'disabled' : ''}>Confirm Import</button>
        </div>
      </div>
    ` : '';

    container.innerHTML = `
      <div class="space-y-5 max-w-[820px]">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 class="text-[22px] font-bold text-[#0A1D42] tracking-[-0.015em]">Registrar Reports</h2>
            <p class="text-[13px] text-[#64748B]">Export official campus summaries or import records</p>
          </div>
          <div class="flex items-center gap-2.5">
            <input type="file" id="reportsImportInput" accept=".xls,.xml,text/xml,application/vnd.ms-excel" class="hidden" />
            <button type="button" id="reportsImportBtn" class="btn-secondary">
              Import Excel
            </button>
            <button type="button" id="reportsExportBtn" class="tactile-btn tactile-btn-green !bg-[#107C41] hover:!bg-[#0B5E31] text-white">
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
              <span>Download Excel</span>
            </button>
          </div>
        </div>

        ${previewHtml}

        <div id="reportsImportStatus" class="${lastImport ? '' : 'hidden '}bg-[#EFF6FF] border border-[#BFDBFE] text-[#1E3A8A] rounded-[8px] px-4 py-3 text-[13px] flex flex-wrap items-center justify-between gap-3">
          <div class="flex flex-wrap items-center gap-3">
            ${canRevert ? '<button type="button" id="revertImportBtn" class="text-[12.5px] font-semibold text-[#DC2626] hover:underline shrink-0">Revert Import</button>' : ''}
            <span id="reportsImportSummary">${lastImport ? esc(`Added ${importTotal} new records (${importParts.join(', ') || 'none'})${skippedTotal > 0 ? ` · ${skippedTotal} duplicates skipped` : ''}`) : ''}</span>
          </div>
          <button type="button" id="dismissImportStatusBtn" class="text-[16px] leading-none font-bold text-[#475569] hover:text-[#0A1D42] shrink-0" aria-label="Dismiss">&times;</button>
        </div>

        <div class="bg-white border border-[#E5E9F0] rounded-[10px] divide-y divide-[#E2E8F0] shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <div class="px-5 py-3.5 flex items-center justify-between">
            <span class="text-[13.5px] text-[#475569]">Academic Term</span>
            <span class="font-semibold text-[#0A1D42] tabular-nums">${esc(state.settings.academicYear)} · ${esc(state.settings.semester)}</span>
          </div>
          <div class="px-5 py-3.5 flex items-center justify-between">
            <span class="text-[13.5px] text-[#475569]">Total Registered Students</span>
            <span class="font-bold text-[#0A1D42] tabular-nums">${state.kpis.totalStudents.toLocaleString()}</span>
          </div>
          <div class="px-5 py-3.5 flex items-center justify-between">
            <span class="text-[13.5px] text-[#475569]">Enrolled This Semester</span>
            <span class="font-bold text-[#0A1D42] tabular-nums">${state.kpis.enrolledThisSemester.toLocaleString()}</span>
          </div>
          <div class="px-5 py-3.5 flex items-center justify-between">
            <span class="text-[13.5px] text-[#475569]">Pending Applications</span>
            <span class="font-bold text-[#0A1D42] tabular-nums">${state.kpis.pendingApplications.toLocaleString()}</span>
          </div>
          <div class="px-5 py-3.5 flex items-center justify-between">
            <span class="text-[13.5px] text-[#475569]">Outstanding Tuition Balance</span>
            <span class="font-bold text-[#0A1D42] tabular-nums">${ACLC.utils.formatPeso(state.kpis.outstandingBalance)}</span>
          </div>
        </div>
      </div>
    `;

    container.querySelector('#reportsExportBtn')?.addEventListener('click', () => {
      if (typeof ACLC.downloadRegistrarExcel === 'function') {
        ACLC.downloadRegistrarExcel();
      }
    });

    const fileInput = container.querySelector('#reportsImportInput');
    container.querySelector('#reportsImportBtn')?.addEventListener('click', () => {
      fileInput?.click();
    });

    fileInput?.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const xmlText = await file.text();
      const preview = ACLC.api.previewExcelWorkbook(xmlText);
      if (Object.keys(preview.summary).length === 0) {
        ACLC.motion.showToast('No matching table sheets found in file');
        return;
      }
      pendingPreview = { fileName: file.name, xmlText, ...preview };
      render(container);
    });

    const clearPreview = () => {
      pendingPreview = null;
      render(container);
    };
    container.querySelector('#cancelImportBtn')?.addEventListener('click', clearPreview);
    container.querySelector('#cancelImportPreviewBtn')?.addEventListener('click', clearPreview);

    container.querySelector('#confirmImportBtn')?.addEventListener('click', async () => {
      if (!pendingPreview) return;
      const xmlText = pendingPreview.xmlText;
      pendingPreview = null;
      const res = await ACLC.api.importExcelWorkbook(xmlText);
      ACLC.motion.showToast(`Added ${res.totalAdded} new records`);
    });

    container.querySelector('#revertImportBtn')?.addEventListener('click', () => {
      if (ACLC.store.revertLastImport()) {
        ACLC._lastImportResult = null;
        ACLC.motion.showToast('Reverted last Excel import');
      }
    });

    container.querySelector('#dismissImportStatusBtn')?.addEventListener('click', () => {
      ACLC._lastImportResult = null;
      render(container);
    });
  }

  ACLC.panels = ACLC.panels || {};
  ACLC.panels.Reports = { render };
})(typeof window !== 'undefined' ? window : globalThis);
