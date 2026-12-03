/**
 * Registrar Clearance & Official Document Service
 * Computes 1-glance student clearance (Requirements, Academics, Cashier)
 * and generates print-ready COR, Official Grade Slip, and Statement of Account documents.
 */
(function (global) {
  'use strict';

  const ACLC = (global.ACLC = global.ACLC || {});

  function getStudentClearance(studentId) {
    const state = ACLC.store.getState();
    const student = state.students.find((s) => s.id === studentId);
    if (!student) {
      return { cleared: false, statusLabel: 'Unknown', holds: [], gwa: null, totalPaid: 0 };
    }

    const holds = [];
    const app = state.applications.find((a) => a.id === studentId);
    if (student.status === 'Incomplete' || (app && app.status === 'Incomplete')) {
      holds.push({ area: 'Requirements', reason: 'Incomplete admission documents', nav: 'Enrollment' });
    } else if (student.status === 'Pending' || (app && app.status === 'For Review')) {
      holds.push({ area: 'Registrar', reason: 'Enrollment application pending review', nav: 'Enrollment' });
    }

    const grades = state.grades.filter((g) => g.studentId === studentId);
    const failedGrades = grades.filter((g) => g.remarks === 'Failed' || (typeof g.final === 'number' && g.final > 3.0));
    if (failedGrades.length > 0) {
      holds.push({
        area: 'Academics',
        reason: `${failedGrades.length} failing grade${failedGrades.length > 1 ? 's' : ''} requiring advisement`,
        nav: 'Grades'
      });
    }

    const numericFinals = grades.map((g) => g.final).filter((v) => typeof v === 'number' && !Number.isNaN(v));
    const gwa = numericFinals.length > 0
      ? Number((numericFinals.reduce((a, b) => a + b, 0) / numericFinals.length).toFixed(2))
      : null;

    const payments = state.payments.filter((p) => p.studentId === studentId);
    const pendingPayments = payments.filter((p) => p.status !== 'Cleared');
    const activePeriod = (state.settings && state.settings.examPeriod) || 'Prelim';
    const paidForPeriod = payments.some((p) =>
      p.status === 'Cleared' && (
        p.examPeriod === activePeriod ||
        p.examPeriod === 'Full Semester' ||
        String(p.type || '').toLowerCase().includes('full semester')
      )
    );

    if (pendingPayments.length > 0) {
      const pendingAmt = pendingPayments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
      holds.push({
        area: 'Cashier',
        reason: `Unsettled balance (${ACLC.utils.formatPeso(pendingAmt)})`,
        nav: 'Payments'
      });
    } else if (!paidForPeriod) {
      holds.push({
        area: 'Cashier',
        reason: `${activePeriod} exam fee not paid`,
        nav: 'Payments'
      });
    }

    const totalPaid = payments
      .filter((p) => p.status === 'Cleared')
      .reduce((sum, p) => sum + Number(p.amount || 0), 0);

    if (student.status === 'Withdrawn') {
      return {
        cleared: false,
        withdrawn: true,
        statusLabel: 'Withdrawn',
        holds: [{ area: 'Registrar', reason: 'Student has permanently withdrawn', nav: 'Students' }],
        gwa,
        totalPaid
      };
    }

    return {
      cleared: holds.length === 0,
      statusLabel: holds.length === 0 ? 'Cleared' : `On Hold (${holds.length})`,
      holds,
      gwa,
      totalPaid
    };
  }

  function buildPrintableHtml(docType, studentId) {
    const state = ACLC.store.getState();
    const esc = ACLC.utils.escapeHtml;
    const student = state.students.find((s) => s.id === studentId);
    if (!student) return '';

    const clearance = getStudentClearance(studentId);
    const issueDate = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    const term = `${state.settings.academicYear} · ${state.settings.semester}`;

    let docTitle = 'Certificate of Registration';
    let bodySection = '';

    if (docType === 'cor') {
      docTitle = 'Certificate of Registration (COR)';
      let enrolledCourses = state.courses.filter((c) => c.section === student.section);
      if (enrolledCourses.length === 0) {
        enrolledCourses = state.courses.filter((c) => c.program === student.program);
      }
      const totalUnits = enrolledCourses.reduce((sum, c) => sum + Number(c.units || 0), 0);
      bodySection = `
        <table>
          <thead>
            <tr>
              <th>Code</th>
              <th>Course Title</th>
              <th>Units</th>
              <th>Schedule</th>
              <th>Room</th>
              <th>Instructor</th>
            </tr>
          </thead>
          <tbody>
            ${enrolledCourses.map((c) => `
              <tr>
                <td><strong>${esc(c.code)}</strong></td>
                <td>${esc(c.title)}</td>
                <td style="text-align:center;">${esc(c.units)}</td>
                <td>${esc(c.schedule)}</td>
                <td>${esc(c.room)}</td>
                <td>${esc(c.instructor)}</td>
              </tr>
            `).join('') || '<tr><td colspan="6" style="text-align:center;">No assigned courses found.</td></tr>'}
          </tbody>
        </table>
        <div class="summary-line"><strong>Total Enrolled Units:</strong> ${totalUnits}</div>
      `;
    } else if (docType === 'grades') {
      docTitle = 'Official Grade Slip';
      const grades = state.grades.filter((g) => g.studentId === studentId);
      bodySection = `
        <table>
          <thead>
            <tr>
              <th>Course</th>
              <th style="text-align:center;">Midterm</th>
              <th style="text-align:center;">Final</th>
              <th style="text-align:center;">Remarks</th>
            </tr>
          </thead>
          <tbody>
            ${grades.map((g) => `
              <tr>
                <td><strong>${esc(g.course)}</strong></td>
                <td style="text-align:center;">${g.midterm !== null ? Number(g.midterm).toFixed(2) : '—'}</td>
                <td style="text-align:center;">${g.final !== null ? Number(g.final).toFixed(2) : '—'}</td>
                <td style="text-align:center;">${esc(g.remarks)}</td>
              </tr>
            `).join('') || '<tr><td colspan="4" style="text-align:center;">No grade entries posted for this term.</td></tr>'}
          </tbody>
        </table>
        <div class="summary-line"><strong>General Weighted Average (GWA):</strong> ${clearance.gwa !== null ? clearance.gwa.toFixed(2) : 'In Progress'}</div>
      `;
    } else if (docType === 'soa') {
      docTitle = 'Statement of Account (SOA)';
      const payments = state.payments.filter((p) => p.studentId === studentId);
      bodySection = `
        <table>
          <thead>
            <tr>
              <th>OR Number</th>
              <th>Description</th>
              <th>Date</th>
              <th style="text-align:right;">Amount</th>
              <th style="text-align:center;">Status</th>
            </tr>
          </thead>
          <tbody>
            ${payments.map((p) => `
              <tr>
                <td><strong>${esc(p.orNumber)}</strong></td>
                <td>${esc(p.type)}</td>
                <td>${esc(p.date)}</td>
                <td style="text-align:right;">${esc(ACLC.utils.formatPeso(p.amount))}</td>
                <td style="text-align:center;">${esc(p.status)}</td>
              </tr>
            `).join('') || '<tr><td colspan="5" style="text-align:center;">No payment transactions recorded.</td></tr>'}
          </tbody>
        </table>
        <div class="summary-line"><strong>Total Cleared Payments:</strong> ${esc(ACLC.utils.formatPeso(clearance.totalPaid))} · <strong>Clearance:</strong> ${esc(clearance.statusLabel)}</div>
      `;
    }

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${esc(docTitle)} — ${esc(student.name)}</title>
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #0F172A; margin: 32px; line-height: 1.45; }
    .header { display: flex; align-items: center; gap: 16px; border-bottom: 2px solid #0A1D42; padding-bottom: 14px; }
    .header img { width: 64px; height: 64px; border-radius: 50%; object-fit: cover; }
    .school { font-size: 18px; font-weight: 700; color: #0A1D42; letter-spacing: 0.02em; }
    .sub { font-size: 12px; color: #475569; }
    .doc-title { margin: 18px 0 12px; font-size: 16px; font-weight: 700; text-transform: uppercase; color: #0A1D42; }
    .meta { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px 24px; font-size: 13px; margin-bottom: 18px; }
    table { width: 100%; border-collapse: collapse; font-size: 12.5px; margin-top: 8px; }
    th { background: #0A1D42; color: #FFFFFF; padding: 8px 10px; text-align: left; }
    td { border-bottom: 1px solid #CBD5E1; padding: 8px 10px; }
    .summary-line { margin-top: 14px; font-size: 13px; text-align: right; }
    .signatures { margin-top: 48px; display: flex; justify-content: space-between; font-size: 12.5px; }
    .sig-box { width: 220px; text-align: center; border-top: 1px solid #0F172A; padding-top: 6px; }
    @media print { body { margin: 16px; } }
  </style>
</head>
<body>
  <div class="header">
    <img src="assets/aclc-logo.webp" alt="ACLC Seal" />
    <div>
      <div class="school">ACLC COLLEGE ORMOC CITY</div>
      <div class="sub">Office of the College Registrar · Ormoc City, Leyte</div>
      <div class="sub">Academic Term: ${esc(term)} · Issued: ${esc(issueDate)}</div>
    </div>
  </div>
  <div class="doc-title">${esc(docTitle)}</div>
  <div class="meta">
    <div><strong>Student Name:</strong> ${esc(student.name)}</div>
    <div><strong>Student ID:</strong> ${esc(student.id)}</div>
    <div><strong>Program:</strong> ${esc(student.program)}</div>
    <div><strong>Year &amp; Section:</strong> ${esc(student.year)} · ${esc(student.section)}</div>
  </div>
  ${bodySection}
  <div class="signatures">
    <div class="sig-box"><strong>${esc(student.name)}</strong><br/>Student Signature</div>
    <div class="sig-box"><strong>Registrar Admin</strong><br/>College Registrar</div>
  </div>
</body>
</html>`;
  }

  function printDocument(docType, studentId) {
    const html = buildPrintableHtml(docType, studentId);
    if (!html) return false;
    const win = global.open ? global.open('', '_blank', 'width=880,height=720') : null;
    if (!win) {
      if (ACLC.motion) ACLC.motion.showToast('Allow pop-ups to print official documents');
      return false;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 250);
    if (ACLC.motion) ACLC.motion.showToast('Print preview opened');
    return true;
  }

  ACLC.documents = {
    getStudentClearance,
    buildPrintableHtml,
    printDocument
  };
})(typeof window !== 'undefined' ? window : globalThis);
