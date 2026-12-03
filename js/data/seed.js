/**
 * Seed Data & Shared Formatting Utilities
 * Initial campus records used when no live database is connected.
 */
(function (global) {
  'use strict';

  const ACLC = (global.ACLC = global.ACLC || {});

  ACLC.utils = {
    escapeHtml: function (value) {
      return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    },
    escapeCsvCell: function (value) {
      const str = String(value ?? '');
      if (/[",\n\r]/.test(str)) {
        return '"' + str.replace(/"/g, '""') + '"';
      }
      return str;
    },
    formatPeso: function (amount) {
      return '₱' + Number(amount || 0).toLocaleString('en-PH');
    },
    emptyCatHtml: function (subtitle, actionHtml) {
      const sub = subtitle ? `<p class="text-[12.5px] text-[#64748B]">${ACLC.utils.escapeHtml(subtitle)}</p>` : '';
      const act = actionHtml ? `<div class="pt-1">${actionHtml}</div>` : '';
      return `
        <div class="py-7 px-4 flex flex-col items-center justify-center text-center gap-2">
          <img src="assets/empty-cat.gif" alt="" aria-hidden="true" class="w-[46px] h-auto select-none pointer-events-none" />
          <p class="text-[14px] font-semibold text-[#0A1D42]">Oops, there's nothing here.</p>
          ${sub}
          ${act}
        </div>
      `;
    },
    sortByState: function (list, sortState, numericKeys) {
      if (!sortState || !sortState.key || sortState.step === 0) return list;
      const { key, step } = sortState;
      const dir = step === 1 ? 1 : -1;
      const isNum = Array.isArray(numericKeys) && numericKeys.includes(key);
      return list.slice().sort((a, b) => {
        const va = a[key];
        const vb = b[key];
        if (isNum) {
          return ((Number(va) || 0) - (Number(vb) || 0)) * dir;
        }
        return String(va ?? '').localeCompare(String(vb ?? '')) * dir;
      });
    },
    nextSortState: function (sortState, key) {
      if (sortState.key === key) {
        const nextStep = (sortState.step + 1) % 3;
        return nextStep === 0 ? { key: null, step: 0 } : { key, step: nextStep };
      }
      return { key, step: 1 };
    },
    sortArrow: function (sortState, key) {
      if (!sortState || sortState.key !== key || sortState.step === 0) return '';
      return sortState.step === 1 ? ' ↑' : ' ↓';
    },
    bindDirtySave: function (formEl, btnEl) {
      if (!formEl || !btnEl) return { reset: function () {} };
      const getFields = () => Array.from(formEl.querySelectorAll('input, select, textarea'))
        .filter((el) => el.type !== 'hidden' && !el.closest('[data-ignore-dirty]'));
      const snapshot = () => getFields().map((el) => (
        el.type === 'checkbox' || el.type === 'radio' ? String(el.checked) : String(el.value)
      ));
      let initial = snapshot();
      const applyState = (dirty) => {
        btnEl.disabled = !dirty;
        btnEl.className = dirty
          ? 'tactile-btn tactile-btn-green'
          : 'btn-secondary opacity-60 cursor-default';
      };
      const sync = () => {
        const current = snapshot();
        const dirty = current.length !== initial.length || current.some((v, i) => v !== initial[i]);
        applyState(dirty);
      };
      const reset = () => {
        initial = snapshot();
        applyState(false);
      };
      applyState(false);
      formEl.addEventListener('input', sync);
      formEl.addEventListener('change', sync);
      return { reset, sync };
    }
  };

  const EMPTY_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((m) => ({ m, e: 0, w: 0 }));

  ACLC.seed = {
    kpis: {
      totalStudents: 0,
      enrolledThisSemester: 0,
      pendingApplications: 0,
      outstandingBalance: 0
    },
    nextStudentSeq: 1,
    nextOrSeq: 1,
    applications: [],
    students: [],
    courses: [],
    faculty: [],
    attendance: [],
    grades: [],
    payments: [],
    calendar: [],
    notifications: [],
    enrollmentDatasets: {
      '2025-2026': EMPTY_MONTHS.map((x) => ({ ...x })),
      '2024-2025': EMPTY_MONTHS.map((x) => ({ ...x })),
      '2023-2024': EMPTY_MONTHS.map((x) => ({ ...x })),
      '2022-2023': EMPTY_MONTHS.map((x) => ({ ...x })),
      '2021-2022': EMPTY_MONTHS.map((x) => ({ ...x }))
    },
    settings: {
      academicYear: '2025-2026',
      semester: '1st Semester',
      examPeriod: 'Prelim',
      programs: ['BSIT', 'BSBA', 'BSED'],
      paymentTypes: ['Tuition Downpayment', 'Full Semester Tuition', 'Miscellaneous Fee', 'Lab & Library Fee'],
      autoApproveCleared: false,
      autoLockAttendance: true,
      emailAlerts: true,
      lateFeeGraceDays: 15
    }
  };

  ACLC.demoSeed = {
    kpis: {
      totalStudents: 2486,
      enrolledThisSemester: 1932,
      pendingApplications: 124,
      outstandingBalance: 486250
    },
    nextStudentSeq: 106,
    nextOrSeq: 8421,

    applications: [
      { name: 'Dela Cruz, Maria Angelica', id: '2025-000101', program: 'BSIT', date: 'May 20, 2025', status: 'For Review' },
      { name: 'Villanueva, John Paolo', id: '2025-000102', program: 'BSBA', date: 'May 19, 2025', status: 'For Review' },
      { name: 'Reyes, Lady Shane', id: '2025-000103', program: 'BSIT', date: 'May 18, 2025', status: 'Approved' },
      { name: 'Manlangit, Kyle Andrei', id: '2025-000104', program: 'BSED', date: 'May 17, 2025', status: 'Incomplete' },
      { name: 'Torres, Patricia Mae', id: '2025-000105', program: 'BSBA', date: 'May 16, 2025', status: 'Approved' }
    ],

    students: [
      { id: '2025-000101', name: 'Dela Cruz, Maria Angelica', program: 'BSIT', year: '1st Year', section: 'BSIT-1A', email: 'm.delacruz@aclc-ormoc.edu.ph', status: 'Enrolled' },
      { id: '2025-000102', name: 'Villanueva, John Paolo', program: 'BSBA', year: '1st Year', section: 'BSBA-1A', email: 'j.villanueva@aclc-ormoc.edu.ph', status: 'Pending' },
      { id: '2025-000103', name: 'Reyes, Lady Shane', program: 'BSIT', year: '2nd Year', section: 'BSIT-2A', email: 'l.reyes@aclc-ormoc.edu.ph', status: 'Enrolled' },
      { id: '2025-000104', name: 'Manlangit, Kyle Andrei', program: 'BSED', year: '1st Year', section: 'BSED-1A', email: 'k.manlangit@aclc-ormoc.edu.ph', status: 'Incomplete' },
      { id: '2025-000105', name: 'Torres, Patricia Mae', program: 'BSBA', year: '3rd Year', section: 'BSBA-3B', email: 'p.torres@aclc-ormoc.edu.ph', status: 'Enrolled' },
      { id: '2024-000042', name: 'Bautista, Christian Jade', program: 'BSIT', year: '3rd Year', section: 'BSIT-3A', email: 'c.bautista@aclc-ormoc.edu.ph', status: 'Enrolled' },
      { id: '2023-000019', name: 'Navarro, Camille Joy', program: 'BSED', year: '4th Year', section: 'BSED-4A', email: 'c.navarro@aclc-ormoc.edu.ph', status: 'Enrolled' }
    ],

    courses: [
      { code: 'IT 101', title: 'Introduction to Computing', program: 'BSIT', units: 3, section: 'BSIT-1A', schedule: 'MWF 8:00–9:00 AM', room: 'Lab 201', instructor: 'Engr. R. Magno', enrolled: 42, capacity: 45 },
      { code: 'IT 204', title: 'Data Structures & Algorithms', program: 'BSIT', units: 3, section: 'BSIT-2A', schedule: 'TTH 10:00–11:30 AM', room: 'Lab 203', instructor: 'Prof. A. Lim', enrolled: 38, capacity: 40 },
      { code: 'BA 102', title: 'Principles of Management', program: 'BSBA', units: 3, section: 'BSBA-1A', schedule: 'MWF 1:00–2:00 PM', room: 'Rm 304', instructor: 'Dr. E. Caballes', enrolled: 44, capacity: 45 },
      { code: 'BA 301', title: 'Financial Accounting & Reporting', program: 'BSBA', units: 3, section: 'BSBA-3B', schedule: 'TTH 1:30–3:00 PM', room: 'Rm 302', instructor: 'CPA M. Soriano', enrolled: 35, capacity: 40 },
      { code: 'ED 105', title: 'Facilitating Learner-Centered Teaching', program: 'BSED', units: 3, section: 'BSED-1A', schedule: 'MWF 9:00–10:00 AM', room: 'Rm 401', instructor: 'Prof. L. Mercado', enrolled: 31, capacity: 40 }
    ],

    faculty: [
      { id: 'FAC-001', name: 'Engr. Roberto Magno', department: 'CCS / BSIT', designation: 'Program Chair', loadUnits: 21, email: 'r.magno@aclc-ormoc.edu.ph', status: 'Active' },
      { id: 'FAC-002', name: 'Prof. Andrea Lim', department: 'CCS / BSIT', designation: 'Senior Instructor', loadUnits: 18, email: 'a.lim@aclc-ormoc.edu.ph', status: 'Active' },
      { id: 'FAC-003', name: 'Dr. Elena Caballes', department: 'CBA / BSBA', designation: 'Dean of Business', loadUnits: 15, email: 'e.caballes@aclc-ormoc.edu.ph', status: 'Active' },
      { id: 'FAC-004', name: 'CPA Marco Soriano', department: 'CBA / BSBA', designation: 'Part-Time Lecturer', loadUnits: 12, email: 'm.soriano@aclc-ormoc.edu.ph', status: 'Active' },
      { id: 'FAC-005', name: 'Prof. Lorena Mercado', department: 'CED / BSED', designation: 'Instructor II', loadUnits: 18, email: 'l.mercado@aclc-ormoc.edu.ph', status: 'On Leave' }
    ],

    attendance: [
      { studentId: '2025-000101', name: 'Dela Cruz, Maria Angelica', course: 'IT 101', section: 'BSIT-1A', status: 'Present' },
      { studentId: '2025-000103', name: 'Reyes, Lady Shane', course: 'IT 204', section: 'BSIT-2A', status: 'Present' },
      { studentId: '2024-000042', name: 'Bautista, Christian Jade', course: 'IT 101', section: 'BSIT-1A', status: 'Late' },
      { studentId: '2025-000102', name: 'Villanueva, John Paolo', course: 'BA 102', section: 'BSBA-1A', status: 'Absent' },
      { studentId: '2025-000105', name: 'Torres, Patricia Mae', course: 'BA 301', section: 'BSBA-3B', status: 'Present' }
    ],

    grades: [
      { studentId: '2025-000101', name: 'Dela Cruz, Maria Angelica', course: 'IT 101', midterm: 1.50, final: 1.25, remarks: 'Passed' },
      { studentId: '2025-000103', name: 'Reyes, Lady Shane', course: 'IT 204', midterm: 1.75, final: 1.50, remarks: 'Passed' },
      { studentId: '2024-000042', name: 'Bautista, Christian Jade', course: 'IT 101', midterm: 2.25, final: 2.00, remarks: 'Passed' },
      { studentId: '2025-000104', name: 'Manlangit, Kyle Andrei', course: 'ED 105', midterm: 2.75, final: null, remarks: 'In Progress' },
      { studentId: '2025-000105', name: 'Torres, Patricia Mae', course: 'BA 301', midterm: 1.50, final: 1.50, remarks: 'Passed' }
    ],

    payments: [
      { orNumber: 'OR-2025-8418', studentId: '2025-000101', studentName: 'Dela Cruz, Maria Angelica', type: 'Tuition Downpayment', amount: 6500, date: 'May 20, 2025', status: 'Cleared' },
      { orNumber: 'OR-2025-8419', studentId: '2025-000103', studentName: 'Reyes, Lady Shane', type: 'Full Semester Tuition', amount: 18400, date: 'May 19, 2025', status: 'Cleared' },
      { orNumber: 'OR-2025-8420', studentId: '2025-000102', studentName: 'Villanueva, John Paolo', type: 'Miscellaneous Fee', amount: 3200, date: 'May 18, 2025', status: 'Pending' },
      { orNumber: 'OR-2025-8415', studentId: '2025-000104', studentName: 'Manlangit, Kyle Andrei', type: 'Lab & Library Fee', amount: 2850, date: 'May 16, 2025', status: 'Pending' }
    ],

    calendar: [
      { month: 'MAY', day: '26', title: 'Enrollment Period', range: 'May 26 – Jun 20, 2025' },
      { month: 'JUN', day: '23', title: 'Classes Begin', range: 'June 23, 2025' },
      { month: 'AUG', day: '15', title: 'Midterm Examinations', range: 'Aug 15 – Aug 21, 2025' },
      { month: 'OCT', day: '27', title: 'Final Examinations', range: 'Oct 27 – Nov 2, 2025' },
      { month: 'NOV', day: '7', title: 'Deadline of Grades', range: 'November 7, 2025' }
    ],

    enrollmentDatasets: {
      thisYear: [
        { m: 'Jan', e: 1000, w: 110 },
        { m: 'Feb', e: 1210, w: 130 },
        { m: 'Mar', e: 1310, w: 140 },
        { m: 'Apr', e: 1450, w: 150 },
        { m: 'May', e: 1720, w: 170 },
        { m: 'Jun', e: 1880, w: 180 },
        { m: 'Jul', e: 1980, w: 180 },
        { m: 'Aug', e: 2060, w: 180 },
        { m: 'Sep', e: 2050, w: 180 },
        { m: 'Oct', e: 1980, w: 170 },
        { m: 'Nov', e: 1900, w: 160 },
        { m: 'Dec', e: 1700, w: 150 }
      ],
      lastYear: [
        { m: 'Jan', e: 920, w: 100 },
        { m: 'Feb', e: 1080, w: 120 },
        { m: 'Mar', e: 1200, w: 130 },
        { m: 'Apr', e: 1360, w: 140 },
        { m: 'May', e: 1580, w: 160 },
        { m: 'Jun', e: 1720, w: 165 },
        { m: 'Jul', e: 1810, w: 170 },
        { m: 'Aug', e: 1890, w: 160 },
        { m: 'Sep', e: 1850, w: 165 },
        { m: 'Oct', e: 1790, w: 155 },
        { m: 'Nov', e: 1690, w: 145 },
        { m: 'Dec', e: 1540, w: 140 }
      ],
      '2023-2024': [
        { m: 'Jan', e: 840, w: 95 },
        { m: 'Feb', e: 970, w: 105 },
        { m: 'Mar', e: 1110, w: 115 },
        { m: 'Apr', e: 1220, w: 125 },
        { m: 'May', e: 1410, w: 140 },
        { m: 'Jun', e: 1560, w: 150 },
        { m: 'Jul', e: 1640, w: 155 },
        { m: 'Aug', e: 1710, w: 150 },
        { m: 'Sep', e: 1680, w: 145 },
        { m: 'Oct', e: 1600, w: 140 },
        { m: 'Nov', e: 1510, w: 130 },
        { m: 'Dec', e: 1390, w: 125 }
      ]
    },

    settings: {
      academicYear: '2025-2026',
      semester: '1st Semester',
      autoApproveCleared: false,
      autoLockAttendance: true,
      emailAlerts: true,
      lateFeeGraceDays: 15
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
