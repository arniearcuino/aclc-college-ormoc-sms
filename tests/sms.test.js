const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');

function createDomStub() {
  const noop = () => {};
  function makeEl() {
    return {
      innerHTML: '',
      textContent: '',
      value: '',
      style: {},
      classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
      setAttribute: noop,
      getAttribute: () => '',
      addEventListener: noop,
      querySelector: () => null,
      querySelectorAll: () => [],
      appendChild: noop,
      getBoundingClientRect: () => ({ left: 0, width: 100 })
    };
  }
  return {
    getElementById: () => makeEl(),
    querySelector: () => makeEl(),
    querySelectorAll: () => [],
    createElement: () => makeEl(),
    addEventListener: noop,
    makeEl
  };
}

function loadAppContext(injectedEnv, withDemoData = true) {
  const doc = createDomStub();
  const context = {
    console,
    Date,
    Number,
    String,
    Boolean,
    Array,
    Object,
    Set,
    JSON,
    Math,
    parseFloat,
    encodeURIComponent,
    setTimeout,
    clearTimeout,
    document: doc,
    matchMedia: () => ({ matches: false })
  };
  context.window = context;
  context.globalThis = context;
  if (injectedEnv) {
    context.__ENV__ = injectedEnv;
  }
  vm.createContext(context);

  const files = [
    'config/env.js',
    'db/client.js',
    'js/data/seed.js',
    'js/core/store.js',
    'js/core/motion.js',
    'js/services/api.js',
    'js/services/documents.js',
    'js/panels/overview.js',
    'js/panels/students.js',
    'js/panels/enrollment.js',
    'js/panels/courses.js',
    'js/panels/faculty.js',
    'js/panels/attendance.js',
    'js/panels/grades.js',
    'js/panels/payments.js',
    'js/panels/reports.js',
    'js/panels/settings.js'
  ];

  for (const rel of files) {
    const code = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    vm.runInContext(code, context, { filename: rel });
  }
  if (withDemoData && context.ACLC.demoSeed) {
    context.ACLC.store.importWorkbookData(JSON.parse(JSON.stringify(context.ACLC.demoSeed)));
    context.ACLC.store.getState().kpis = JSON.parse(JSON.stringify(context.ACLC.demoSeed.kpis));
  }
  return { context, doc };
}

test('env.js loads defaults and respects injected __ENV__ without hardcoding secrets', () => {
  const { context: c1 } = loadAppContext();
  assert.equal(c1.ACLC.env.API_BASE_URL, '');
  assert.equal(c1.ACLC.env.DATABASE_URL, '');
  assert.equal(c1.ACLC.env.hasRemoteApi(), false);
  assert.equal(c1.ACLC.env.CAMPUS_CODE, 'ORMOC');

  const { context: c2 } = loadAppContext({ API_BASE_URL: 'https://db.example.test', CAMPUS_CODE: 'ORMOC-2' });
  assert.equal(c2.ACLC.env.hasRemoteApi(), true);
  assert.equal(c2.ACLC.env.CAMPUS_CODE, 'ORMOC-2');
});

test('db/client.js stays offline when API_BASE_URL is empty', async () => {
  const { context } = loadAppContext();
  assert.equal(context.ACLC.db.isConnected(), false);
  const res = await context.ACLC.db.request('/students');
  assert.equal(res.ok, false);
  assert.equal(res.offline, true);
  assert.equal(res.data, null);
});

test('utils escapeHtml and escapeCsvCell handle XSS and CSV special chars', () => {
  const { context } = loadAppContext();
  const { escapeHtml, escapeCsvCell, formatPeso } = context.ACLC.utils;

  assert.equal(escapeHtml('<script>"test"&\'</script>'), '&lt;script&gt;&quot;test&quot;&amp;&#39;&lt;/script&gt;');
  assert.equal(escapeCsvCell('Dela Cruz, Maria'), '"Dela Cruz, Maria"');
  assert.equal(escapeCsvCell('Say "Hi"'), '"Say ""Hi"""');
  assert.equal(escapeCsvCell('BSIT'), 'BSIT');
  assert.equal(formatPeso(486250), '₱486,250');
});

test('store handles addStudentApplication, edge cases, and status transitions', () => {
  const { context } = loadAppContext(undefined, false);
  const store = context.ACLC.store;
  store.importWorkbookData(JSON.parse(JSON.stringify(context.ACLC.demoSeed)));

  const initialTotal = store.getState().kpis.totalStudents;
  const initialPending = store.getState().kpis.pendingApplications;

  // Empty/whitespace name must be rejected
  assert.equal(store.addStudentApplication({ name: '   ', program: 'BSIT', status: 'For Review' }), null);
  assert.equal(store.getState().kpis.totalStudents, initialTotal);

  // Add For Review application
  const created = store.addStudentApplication({ name: 'Santos, Miguel', program: 'BSIT', status: 'For Review' });
  assert.ok(created);
  assert.equal(store.getState().kpis.totalStudents, initialTotal + 1);
  assert.equal(store.getState().kpis.pendingApplications, initialPending + 1);

  // Transition For Review -> Approved
  const updated = store.updateApplicationStatus(created.id, 'Approved');
  assert.equal(updated, true);
  assert.equal(store.getState().kpis.pendingApplications, initialPending);
});

test('store validates grade bounds (1.00 - 5.00) and payment bounds (> 0)', () => {
  const { context } = loadAppContext();
  const store = context.ACLC.store;

  assert.equal(store.updateGrade('2025-000101', 'IT 101', 0.5), false);
  assert.equal(store.updateGrade('2025-000101', 'IT 101', 5.5), false);
  assert.equal(store.updateGrade('2025-000101', 'IT 101', 'invalid'), false);
  assert.equal(store.updateGrade('2025-000101', 'IT 101', 3.5), true);
  assert.equal(store.getState().grades[0].remarks, 'Failed');

  assert.equal(store.recordPayment({ studentId: '2025-000101', amount: 0 }), null);
  assert.equal(store.recordPayment({ studentId: '2025-000101', amount: -500 }), null);
  const pay = store.recordPayment({ studentId: '2025-000101', studentName: 'Dela Cruz', type: 'Tuition', amount: 5000, status: 'Pending' });
  assert.ok(pay);
  assert.equal(store.getState().kpis.outstandingBalance, 11050);
  assert.equal(store.updatePaymentStatus(pay.orNumber, 'Cleared'), true);
  assert.equal(store.getState().kpis.outstandingBalance, 6050);
});

test('all 10 panels exist, render without throwing, and contain zero unicode emojis', () => {
  const { context, doc } = loadAppContext();
  const expectedPanels = [
    'Overview',
    'Students',
    'Enrollment',
    'Courses & Sections',
    'Faculty',
    'Attendance',
    'Grades',
    'Payments',
    'Reports',
    'Settings'
  ];

  const emojiRegex = /[\u{1F300}-\u{1FAFF}]/u;

  for (const name of expectedPanels) {
    const mod = context.ACLC.panels[name];
    assert.ok(mod && typeof mod.render === 'function', `Missing render() on panel: ${name}`);
    const container = doc.makeEl();
    mod.render(container);
    if (name !== 'Overview') {
      assert.ok(container.innerHTML.length > 50, `Panel ${name} rendered empty HTML`);
    }
    assert.equal(emojiRegex.test(container.innerHTML), false, `Panel ${name} contains emoji slop`);
  }
});

test('HTML file links all chunked CSS/JS files and contains zero emojis', () => {
  const html = fs.readFileSync(path.join(ROOT, 'aclc_college_ormoc_city_student_management_system.html'), 'utf8');
  const emojiRegex = /[\u{1F300}-\u{1FAFF}]/u;
  assert.equal(emojiRegex.test(html), false, 'HTML contains unicode emoji');
  for (const asset of [
    'css/tokens.css',
    'css/base.css',
    'css/components.css',
    'css/animations.css',
    'config/env.js',
    'db/client.js',
    'js/app.js'
  ]) {
    assert.ok(html.includes(asset), `HTML missing reference to ${asset}`);
  }
  assert.equal(html.includes('bg-[#F8FAFC] border border-[#E2E8F0] rounded-[8px] p-3.5'), false, 'createReportModal should not nest a bordered card');
});

test('db/client.js handles network errors and non-JSON responses gracefully', async () => {
  const { context } = loadAppContext({ API_BASE_URL: 'https://api.example.test' });
  context.AbortController = AbortController;
  context.fetch = async () => {
    throw new Error('ECONNREFUSED');
  };
  const errRes = await context.ACLC.db.request('/students');
  assert.equal(errRes.ok, false);
  assert.equal(errRes.offline, false);
  assert.equal(errRes.error, 'ECONNREFUSED');

  context.fetch = async () => ({
    ok: true,
    status: 204,
    headers: { get: () => '' },
    json: async () => ({}),
    text: async () => ''
  });
  const noContentRes = await context.ACLC.db.request('/students', { method: 'DELETE' });
  assert.equal(noContentRes.ok, true);
  assert.equal(noContentRes.status, 204);
  assert.equal(noContentRes.data, null);
});

test('store persists and hydrates state via localStorage', () => {
  const mem = {};
  const storageStub = {
    getItem: (k) => (Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null),
    setItem: (k, v) => { mem[k] = String(v); }
  };
  const { context: c1 } = loadAppContext();
  c1.localStorage = storageStub;
  c1.ACLC.store.updateSettings({ semester: 'Summer' });
  const key = c1.ACLC.store.getStorageKey();
  assert.ok(mem[key], 'Expected state to be persisted in localStorage');

  const doc = createDomStub();
  const c2 = {
    console, Date, Number, String, Boolean, Array, Object, Set, JSON, Math, parseFloat, encodeURIComponent,
    setTimeout, clearTimeout, document: doc, localStorage: storageStub, matchMedia: () => ({ matches: false })
  };
  c2.window = c2;
  c2.globalThis = c2;
  vm.createContext(c2);
  for (const rel of ['config/env.js', 'js/data/seed.js', 'js/core/store.js']) {
    vm.runInContext(fs.readFileSync(path.join(ROOT, rel), 'utf8'), c2, { filename: rel });
  }
  assert.equal(c2.ACLC.store.getState().settings.semester, 'Summer');
});

test('attendance filters by searchQuery and all table panels render actionable empty states', () => {
  const { context, doc } = loadAppContext();
  const store = context.ACLC.store;

  store.setSearchQuery('Dela Cruz');
  const attContainer = doc.makeEl();
  context.ACLC.panels.Attendance.render(attContainer);
  assert.ok(attContainer.innerHTML.includes('Dela Cruz, Maria Angelica'));
  assert.equal(attContainer.innerHTML.includes('Villanueva, John Paolo'), false);

  store.setSearchQuery('___NO_MATCH_XYZ___');
  for (const name of ['Students', 'Enrollment', 'Courses & Sections', 'Faculty', 'Attendance', 'Grades', 'Payments']) {
    const el = doc.makeEl();
    context.ACLC.panels[name].render(el);
    assert.ok(el.innerHTML.includes('Clear'), `Panel ${name} missing actionable empty state button`);
  }
});

test('exportRegistrarExcel and importExcelWorkbook round-trip all 7 database tables', async () => {
  const { context } = loadAppContext();
  const xml = context.ACLC.api.exportRegistrarExcel();
  assert.ok(xml.includes('ss:Name="Students"'));
  assert.ok(xml.includes('ss:Name="Payments"'));

  const modifiedXml = xml
    .replace('Dela Cruz, Maria Angelica', 'Santos, Gabriel Lucas')
    .replace('>2025-000101<', '>2025-000999<');
  const res = await context.ACLC.api.importExcelWorkbook(modifiedXml);
  assert.equal(res.ok, true);
  assert.equal(res.counts.students, 1);
  assert.ok(context.ACLC.store.getState().students.some((s) => s.id === '2025-000999' && s.name === 'Santos, Gabriel Lucas'));
});

test('documents service computes student clearance holds and builds COR, Grade Slip, and SOA HTML', () => {
  const { context } = loadAppContext();
  const docs = context.ACLC.documents;

  // Reyes, Lady Shane (2025-000103) is Enrolled, Approved, Passed, Cleared
  const cleared = docs.getStudentClearance('2025-000103');
  assert.equal(cleared.cleared, true);
  assert.equal(cleared.statusLabel, 'Cleared');
  assert.equal(cleared.gwa, 1.5);

  // Manlangit, Kyle Andrei (2025-000104) is Incomplete -> On Hold
  const held = docs.getStudentClearance('2025-000104');
  assert.equal(held.cleared, false);
  assert.ok(held.holds.some((h) => h.area === 'Requirements'));

  const corHtml = docs.buildPrintableHtml('cor', '2025-000103');
  assert.ok(corHtml.includes('Certificate of Registration (COR)'));
  assert.ok(corHtml.includes('IT 204'));

  const gradesHtml = docs.buildPrintableHtml('grades', '2025-000103');
  assert.ok(gradesHtml.includes('Official Grade Slip'));
  assert.ok(gradesHtml.includes('1.50'));

  const soaHtml = docs.buildPrintableHtml('soa', '2025-000103');
  assert.ok(soaHtml.includes('Statement of Account (SOA)'));
  assert.ok(soaHtml.includes('ACLC COLLEGE ORMOC CITY'));
});

test('default seed starts in 0-population empty state across KPIs and tables', () => {
  const { context, doc } = loadAppContext(undefined, false);
  const state = context.ACLC.store.getState();
  assert.equal(state.kpis.totalStudents, 0);
  assert.equal(state.kpis.enrolledThisSemester, 0);
  assert.equal(state.kpis.pendingApplications, 0);
  assert.equal(state.kpis.outstandingBalance, 0);
  assert.equal(state.students.length, 0);
  assert.equal(state.applications.length, 0);

  const el = doc.makeEl();
  context.ACLC.panels.Students.render(el);
  assert.ok(el.innerHTML.includes('0 student records'));
  assert.ok(el.innerHTML.includes('empty-cat.gif'));
});

test('exportSingleSheetExcel exports only the selected sheet and importWorkbookData computes KPI math', () => {
  const { context } = loadAppContext(undefined, false);
  context.ACLC.store.importWorkbookData(JSON.parse(JSON.stringify(context.ACLC.demoSeed)));

  const studentsOnlyXml = context.ACLC.api.exportSingleSheetExcel('Students');
  assert.ok(studentsOnlyXml.includes('ss:Name="Students"'));
  assert.equal(studentsOnlyXml.includes('ss:Name="Payments"'), false);

  const kpis = context.ACLC.store.getState().kpis;
  // From demoSeed: 7 students, 5 Enrolled, 2 pending apps (2 For Review; Incomplete excluded), 2 Pending payments (3200 + 2850 = 6050)
  assert.equal(kpis.totalStudents, 7);
  assert.equal(kpis.enrolledThisSemester, 5);
  assert.equal(kpis.pendingApplications, 2);
  assert.equal(kpis.outstandingBalance, 6050);
});

test('settings manages dynamic programs/paymentTypes, branded Excel headers, and Gmail subject parsing', () => {
  const { context, doc } = loadAppContext(undefined, false);
  const store = context.ACLC.store;

  assert.equal(store.addProgram('BSCS'), true);
  assert.ok(store.getState().settings.programs.includes('BSCS'));
  assert.equal(store.addPaymentType('Graduation Fee'), true);
  assert.ok(store.getState().settings.paymentTypes.includes('Graduation Fee'));

  const parsed = context.ACLC.api.parseGmailEnrollmentSubject('[ACLC-ENROLL] BSCS - Cruz, Mateo', 'fallback');
  assert.equal(parsed.name, 'Cruz, Mateo');
  assert.equal(parsed.program, 'BSCS');
  assert.equal(parsed.status, 'For Review');

  // Students panel should not render Add Student button
  const studEl = doc.makeEl();
  context.ACLC.panels.Students.render(studEl);
  assert.equal(studEl.innerHTML.includes('studentsAddBtn'), false);

  // Branded Excel export includes ACLC banner & unique per-column header styles
  const xml = context.ACLC.api.exportSingleSheetExcel('Students');
  assert.ok(xml.includes('ACLC COLLEGE ORMOC CITY'));
  assert.ok(xml.includes('ColHdr0'));
  assert.ok(xml.includes('ColHdr1'));
});

test('importExcelWorkbook skips duplicates, supports revertLastImport, and CRUD deletes records', async () => {
  const { context } = loadAppContext(undefined, false);
  const store = context.ACLC.store;
  const api = context.ACLC.api;

  // Build XML from demoSeed
  store.importWorkbookData(JSON.parse(JSON.stringify(context.ACLC.demoSeed)));
  const xml = api.exportRegistrarExcel();
  store.resetForTests();

  // First import into empty store adds all 7 students
  const first = await api.importExcelWorkbook(xml);
  assert.equal(first.counts.students, 7);
  assert.equal(first.totalSkipped, 0);

  // Second import of same file skips all duplicates and does not overwrite
  const second = await api.importExcelWorkbook(xml);
  assert.equal(second.totalAdded, 0);
  assert.ok(second.totalSkipped >= 36);

  // Revert restores pre-second-import state; and CRUD edit/delete works
  assert.equal(store.updateStudent('2025-000101', { section: 'BSIT-1B' }), true);
  assert.equal(store.getState().students.find((s) => s.id === '2025-000101').section, 'BSIT-1B');
  assert.equal(store.deleteStudent('2025-000101'), true);
  assert.equal(store.getState().students.length, 6);
  assert.equal(store.deleteApplication('2025-000101'), true);
  assert.equal(store.getState().applications.length, 4);
  assert.equal(store.revertLastImport(), true);
});

