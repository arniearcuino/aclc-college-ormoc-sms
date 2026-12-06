/**
 * Centralized Reactive State Store
 * Manages application state and optional localStorage persistence.
 */
(function (global) {
  'use strict';

  const ACLC = (global.ACLC = global.ACLC || {});

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function getStorageKey() {
    const code = (ACLC.env && ACLC.env.CAMPUS_CODE) || 'ORMOC';
    return `aclc_sms_${code}_state_v2`;
  }

  function loadPersistedState() {
    try {
      if (typeof global.localStorage === 'undefined') return null;
      const raw = global.localStorage.getItem(getStorageKey());
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function savePersistedState(current) {
    try {
      if (typeof global.localStorage === 'undefined') return;
      const persistable = {
        kpis: current.kpis,
        nextStudentSeq: current.nextStudentSeq,
        nextOrSeq: current.nextOrSeq,
        applications: current.applications,
        students: current.students,
        courses: current.courses,
        faculty: current.faculty,
        attendance: current.attendance,
        grades: current.grades,
        payments: current.payments,
        calendar: current.calendar,
        notifications: current.notifications,
        enrollmentDatasets: current.enrollmentDatasets,
        settings: current.settings
      };
      global.localStorage.setItem(getStorageKey(), JSON.stringify(persistable));
    } catch (_) {
      // Ignore storage quota or private-mode errors
    }
  }

  function createInitialState(useStorage) {
    const s = clone(ACLC.seed);
    if (ACLC.env) {
      s.settings.academicYear = ACLC.env.ACADEMIC_YEAR || s.settings.academicYear;
      s.settings.semester = ACLC.env.ACTIVE_SEMESTER || s.settings.semester;
    }
    const saved = useStorage ? loadPersistedState() : null;
    return {
      activeNav: 'Overview',
      searchQuery: '',
      selectedYearChart: '2025-2026',
      ...s,
      ...(saved && typeof saved === 'object' ? saved : {})
    };
  }

  let state = createInitialState(true);
  let preImportSnapshot = null;
  const listeners = new Set();

  function recomputeKpisAndChart() {
    state.kpis.totalStudents = state.students.length;
    state.kpis.enrolledThisSemester = state.students.filter((s) => s.status === 'Enrolled' || s.status === 'Approved').length;
    state.kpis.pendingApplications = state.applications.filter((a) => a.status === 'For Review').length;
    state.kpis.outstandingBalance = state.payments
      .filter((p) => p.status !== 'Cleared')
      .reduce((sum, p) => sum + Number(p.amount || 0), 0);

    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const buckets = {};
    months.forEach((m) => { buckets[m] = { m, e: 0, w: 0 }; });
    const curMonth = months[new Date().getMonth()];
    const studentById = new Map(state.students.map((s) => [s.id, s]));
    const appDateById = new Map();
    state.applications.forEach((app) => {
      if (app.date) appDateById.set(app.id, app.date);
      const d = app.date ? new Date(app.date) : null;
      const mName = d && !Number.isNaN(d.getTime()) ? months[d.getMonth()] : curMonth;
      const linkedStud = studentById.get(app.id);
      if (app.status === 'Approved' && (!linkedStud || linkedStud.status !== 'Withdrawn')) {
        buckets[mName].e += 1;
      }
    });
    const appIds = new Set(state.applications.map((a) => a.id));
    state.students.forEach((s) => {
      if (s.status === 'Withdrawn') {
        const refDate = s.withdrawnDate || appDateById.get(s.id);
        const d = refDate ? new Date(refDate) : null;
        const mName = d && !Number.isNaN(d.getTime()) ? months[d.getMonth()] : curMonth;
        buckets[mName].w += 1;
      } else if (!appIds.has(s.id) && (s.status === 'Enrolled' || s.status === 'Approved')) {
        buckets[curMonth].e += 1;
      }
    });
    state.enrollmentDatasets = state.enrollmentDatasets || {};
    state.enrollmentDatasets[state.settings.academicYear] = months.map((m) => buckets[m]);

    // Sync each course's enrolled count from actual active (non-withdrawn) students in that section
    const sectionCounts = {};
    state.students.forEach((s) => {
      if (s.status === 'Withdrawn') return;
      const sec = String(s.section || '').trim();
      if (sec) sectionCounts[sec] = (sectionCounts[sec] || 0) + 1;
    });
    (state.courses || []).forEach((c) => {
      c.enrolled = sectionCounts[String(c.section || '').trim()] || 0;
    });

    // Keep nextStudentSeq and nextOrSeq ahead of any imported/existing IDs to prevent collisions
    let maxStudSeq = 0;
    [...(state.students || []), ...(state.applications || [])].forEach((r) => {
      const m = String(r.id || '').match(/^\d{4}-(\d+)$/);
      if (m) maxStudSeq = Math.max(maxStudSeq, Number(m[1]) || 0);
    });
    if (maxStudSeq >= state.nextStudentSeq) state.nextStudentSeq = maxStudSeq + 1;

    let maxOrSeq = 0;
    (state.payments || []).forEach((p) => {
      const m = String(p.orNumber || '').match(/(\d+)$/);
      if (m) maxOrSeq = Math.max(maxOrSeq, Number(m[1]) || 0);
    });
    if (maxOrSeq >= state.nextOrSeq) state.nextOrSeq = maxOrSeq + 1;
  }

  function notify(topic) {
    if (topic !== 'nav' && topic !== 'search' && topic !== 'chart' && topic !== 'reset') {
      savePersistedState(state);
    }
    listeners.forEach((fn) => {
      try {
        fn(state, topic);
      } catch (_) {
        // Keep other subscribers running
      }
    });
  }

  ACLC.store = {
    getState: function () {
      return state;
    },

    subscribe: function (fn) {
      listeners.add(fn);
      return function unsubscribe() {
        listeners.delete(fn);
      };
    },

    setActiveNav: function (navName) {
      state.activeNav = navName;
      notify('nav');
    },

    setSearchQuery: function (query) {
      state.searchQuery = String(query || '');
      notify('search');
    },

    setSelectedYearChart: function (yearKey) {
      state.selectedYearChart = yearKey;
      notify('chart');
    },

    addStudentApplication: function ({ name, program, status, notes, emailFrom, yearNum, sectionLetter }) {
      const cleanName = String(name || '').trim();
      if (!cleanName) return null;

      const cleanProg = String(program || 'BSIT').trim().toUpperCase() || 'BSIT';
      state.settings.programs = state.settings.programs || [];
      if (!state.settings.programs.includes(cleanProg)) {
        state.settings.programs.push(cleanProg);
      }

      const yr = Number(yearNum) >= 1 && Number(yearNum) <= 4 ? Number(yearNum) : 1;
      const yearLabels = { 1: '1st Year', 2: '2nd Year', 3: '3rd Year', 4: '4th Year' };
      const yearLabel = yearLabels[yr] || '1st Year';

      let assignedSection = '';
      if (sectionLetter) {
        assignedSection = `${cleanProg}-${yr}${String(sectionLetter).trim().toUpperCase()}`;
      } else {
        // Automatic alphabetical section balancing (A, B, C...) based on available course capacity
        const prefix = `${cleanProg}-${yr}`;
        const matchingCourses = (state.courses || [])
          .filter((c) => String(c.section || '').toUpperCase().startsWith(prefix))
          .sort((a, b) => String(a.section).localeCompare(String(b.section)));
        const available = matchingCourses.find((c) => (Number(c.enrolled) || 0) < (Number(c.capacity) || 45));
        if (available) {
          assignedSection = available.section;
        } else if (matchingCourses.length > 0) {
          assignedSection = matchingCourses[0].section;
        } else {
          assignedSection = `${prefix}A`;
        }
      }

      const ayPrefix = String((state.settings && state.settings.academicYear) || '2025-2026').split('-')[0] || '2025';
      const newId = `${ayPrefix}-${String(state.nextStudentSeq++).padStart(6, '0')}`;
      const today = new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });

      const appRecord = {
        name: cleanName,
        id: newId,
        program: cleanProg,
        date: today,
        status,
        notes: String(notes || '').trim(),
        emailFrom: String(emailFrom || '').trim()
      };
      state.applications.unshift(appRecord);

      state.students.unshift({
        id: newId,
        name: cleanName,
        program: cleanProg,
        year: yearLabel,
        section: assignedSection,
        email: `${newId.toLowerCase()}@aclc-ormoc.edu.ph`,
        status: status === 'Approved' ? 'Enrolled' : status
      });

      recomputeKpisAndChart();
      notify('applications');
      return appRecord;
    },

    updateApplicationStatus: function (id, newStatus) {
      const app = state.applications.find((a) => a.id === id);
      if (!app || app.status === newStatus) return false;

      const wasPending = app.status === 'For Review' || app.status === 'Incomplete';
      const isPending = newStatus === 'For Review' || newStatus === 'Incomplete';

      app.status = newStatus;
      if (wasPending && !isPending) {
        state.kpis.pendingApplications = Math.max(0, state.kpis.pendingApplications - 1);
        if (newStatus === 'Approved') {
          state.kpis.enrolledThisSemester += 1;
        }
      } else if (!wasPending && isPending) {
        state.kpis.pendingApplications += 1;
        if (state.kpis.enrolledThisSemester > 0) {
          state.kpis.enrolledThisSemester -= 1;
        }
      }

      const student = state.students.find((s) => s.id === id);
      if (student) {
        student.status = newStatus === 'Approved' ? 'Enrolled' : newStatus;
      }

      recomputeKpisAndChart();
      notify('applications');
      return true;
    },

    updateAttendanceStatus: function (studentId, courseCode, newStatus) {
      let row = state.attendance.find(
        (r) => r.studentId === studentId && r.course === courseCode
      );
      if (!row) {
        const stud = state.students.find((s) => s.id === studentId);
        if (!stud) return false;
        row = {
          studentId,
          name: stud.name,
          course: courseCode,
          section: stud.section || '',
          status: newStatus
        };
        state.attendance.unshift(row);
      } else {
        row.status = newStatus;
      }
      notify('attendance');
      return true;
    },

    updateGrade: function (studentId, courseCode, finalGrade, midtermGrade, prelimGrade, prefinalGrade) {
      let row = state.grades.find(
        (g) => g.studentId === studentId && g.course === courseCode
      );
      const parseBound = (val) => {
        if (val === '' || val === null || val === undefined) return { empty: true, val: null };
        const n = parseFloat(val);
        if (Number.isNaN(n) || n < 1.0 || n > 5.0) return { invalid: true };
        return { empty: false, val: Number(n.toFixed(2)) };
      };
      const finParsed = parseBound(finalGrade);
      if (finParsed.invalid) return false;
      const midParsed = midtermGrade !== undefined ? parseBound(midtermGrade) : { empty: true, val: row ? row.midterm : null };
      if (midParsed.invalid) return false;
      const preParsed = prelimGrade !== undefined ? parseBound(prelimGrade) : { empty: true, val: row ? (row.prelim ?? null) : null };
      if (preParsed.invalid) return false;
      const prefinParsed = prefinalGrade !== undefined ? parseBound(prefinalGrade) : { empty: true, val: row ? (row.prefinal ?? null) : null };
      if (prefinParsed.invalid) return false;
      if (finParsed.empty && midParsed.empty && preParsed.empty && prefinParsed.empty) return false;

      if (!row) {
        const stud = state.students.find((s) => s.id === studentId);
        row = {
          studentId,
          name: stud ? stud.name : studentId,
          course: courseCode,
          prelim: null,
          midterm: null,
          prefinal: null,
          final: null,
          remarks: 'In Progress'
        };
        state.grades.unshift(row);
      }

      if (prelimGrade !== undefined) row.prelim = preParsed.val;
      if (midtermGrade !== undefined) row.midterm = midParsed.val;
      if (prefinalGrade !== undefined) row.prefinal = prefinParsed.val;
      if (!finParsed.empty) {
        row.final = finParsed.val;
        row.remarks = row.final <= 3.0 ? 'Passed' : 'Failed';
      } else if (finalGrade === '' || finalGrade === null) {
        row.final = null;
        row.remarks = 'In Progress';
      }
      notify('grades');
      return true;
    },

    recordPayment: function ({ studentId, studentName, type, amount, status, examPeriod }) {
      const numericAmount = Number(amount);
      if (!studentId || !numericAmount || numericAmount <= 0) return null;

      const orNumber = `OR-2025-${state.nextOrSeq++}`;
      const today = new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });

      const payment = {
        orNumber,
        studentId,
        studentName: studentName || studentId,
        type: type || 'Tuition Payment',
        examPeriod: examPeriod || (state.settings && state.settings.examPeriod) || 'Prelim',
        amount: numericAmount,
        date: today,
        status: status || 'Cleared'
      };
      state.payments.unshift(payment);
      recomputeKpisAndChart();
      notify('payments');
      return payment;
    },

    updatePaymentStatus: function (orNumber, newStatus) {
      const p = state.payments.find((x) => x.orNumber === orNumber);
      if (!p || p.status === newStatus) return false;
      p.status = newStatus;
      recomputeKpisAndChart();
      notify('payments');
      return true;
    },

    updatePayment: function (orNumber, updates) {
      const p = state.payments.find((x) => x.orNumber === orNumber);
      if (!p) return false;
      if (updates.amount !== undefined) {
        const amt = Number(updates.amount);
        if (!amt || amt <= 0) return false;
        p.amount = amt;
      }
      if (updates.type !== undefined) p.type = String(updates.type).trim() || p.type;
      if (updates.examPeriod !== undefined) p.examPeriod = String(updates.examPeriod).trim() || p.examPeriod;
      if (updates.status !== undefined) p.status = updates.status;
      recomputeKpisAndChart();
      notify('payments');
      return true;
    },

    updateSettings: function (partial) {
      state.settings = { ...state.settings, ...partial };
      notify('settings');
    },

    importWorkbookData: function (tables) {
      if (!tables || typeof tables !== 'object') return { added: {}, skipped: {}, totalAdded: 0, totalSkipped: 0 };
      preImportSnapshot = clone({
        kpis: state.kpis,
        students: state.students,
        applications: state.applications,
        courses: state.courses,
        faculty: state.faculty,
        attendance: state.attendance,
        grades: state.grades,
        payments: state.payments,
        calendar: state.calendar,
        enrollmentDatasets: state.enrollmentDatasets
      });

      const keyFns = {
        students: (r) => r.id,
        applications: (r) => r.id,
        courses: (r) => r.code,
        faculty: (r) => r.id,
        attendance: (r) => `${r.studentId}::${r.course}`,
        grades: (r) => `${r.studentId}::${r.course}`,
        payments: (r) => r.orNumber,
        calendar: (r) => `${r.month}::${r.day}::${r.title}`
      };

      const added = {};
      const skipped = {};
      let totalAdded = 0;
      let totalSkipped = 0;

      Object.keys(keyFns).forEach((key) => {
        if (!Array.isArray(tables[key]) || tables[key].length === 0) return;
        const getKey = keyFns[key];
        const existingKeys = new Set((state[key] || []).map(getKey));
        const toAdd = [];
        let skipCount = 0;
        tables[key].forEach((row) => {
          const k = getKey(row);
          if (!k || existingKeys.has(k)) {
            skipCount += 1;
          } else {
            existingKeys.add(k);
            toAdd.push(row);
          }
        });
        if (toAdd.length > 0) {
          state[key] = [...(state[key] || []), ...toAdd];
          added[key] = toAdd.length;
          totalAdded += toAdd.length;
        }
        if (skipCount > 0) {
          skipped[key] = skipCount;
          totalSkipped += skipCount;
        }
      });

      recomputeKpisAndChart();
      notify('import');
      return { added, skipped, totalAdded, totalSkipped, canRevert: true };
    },

    revertLastImport: function () {
      if (!preImportSnapshot) return false;
      Object.assign(state, clone(preImportSnapshot));
      preImportSnapshot = null;
      notify('import');
      return true;
    },

    canRevertImport: function () {
      return Boolean(preImportSnapshot);
    },

    updateStudent: function (id, updates) {
      const s = state.students.find((x) => x.id === id);
      if (!s) return false;
      const prevStatus = s.status;
      Object.assign(s, updates);
      if (s.status === 'Withdrawn' && prevStatus !== 'Withdrawn' && !s.withdrawnDate) {
        s.withdrawnDate = new Date().toISOString();
      } else if (s.status !== 'Withdrawn' && s.withdrawnDate) {
        delete s.withdrawnDate;
      }
      recomputeKpisAndChart();
      notify('applications');
      return true;
    },

    deleteStudent: function (id) {
      const before = state.students.length;
      state.students = state.students.filter((s) => s.id !== id);
      if (state.students.length === before) return false;
      recomputeKpisAndChart();
      notify('applications');
      return true;
    },

    deleteApplication: function (id) {
      const before = state.applications.length;
      state.applications = state.applications.filter((a) => a.id !== id);
      if (state.applications.length === before) return false;
      recomputeKpisAndChart();
      notify('applications');
      return true;
    },

    addCourse: function (course) {
      const code = String(course && course.code || '').trim().toUpperCase();
      if (!code || state.courses.some((c) => c.code === code)) return null;
      const rec = {
        code,
        title: String(course.title || '').trim(),
        program: String(course.program || 'BSIT').trim(),
        units: Number(course.units) || 3,
        section: String(course.section || '').trim(),
        schedule: String(course.schedule || '').trim(),
        room: String(course.room || '').trim(),
        instructor: String(course.instructor || '').trim(),
        enrolled: Math.max(0, Number(course.enrolled) || 0),
        capacity: Math.max(1, Number(course.capacity) || 45)
      };
      state.courses.unshift(rec);
      recomputeKpisAndChart();
      notify('courses');
      return rec;
    },

    updateCourse: function (code, updates) {
      const c = state.courses.find((x) => x.code === code);
      if (!c) return false;
      Object.assign(c, updates);
      recomputeKpisAndChart();
      notify('courses');
      return true;
    },

    deleteCourse: function (code) {
      const before = state.courses.length;
      state.courses = state.courses.filter((c) => c.code !== code);
      if (state.courses.length === before) return false;
      notify('import');
      return true;
    },

    addFaculty: function (fac) {
      const id = String(fac && fac.id || '').trim().toUpperCase();
      const name = String(fac && fac.name || '').trim();
      if (!id || !name || state.faculty.some((f) => f.id === id)) return null;
      const rec = {
        id,
        name,
        department: String(fac.department || '').trim(),
        designation: String(fac.designation || '').trim(),
        loadUnits: Math.max(0, Number(fac.loadUnits) || 0),
        email: String(fac.email || '').trim(),
        status: fac.status || 'Active'
      };
      state.faculty.unshift(rec);
      notify('faculty');
      return rec;
    },

    updateFaculty: function (id, updates) {
      const f = state.faculty.find((x) => x.id === id);
      if (!f) return false;
      Object.assign(f, updates);
      notify('faculty');
      return true;
    },

    deleteFaculty: function (id) {
      const before = state.faculty.length;
      state.faculty = state.faculty.filter((f) => f.id !== id);
      if (state.faculty.length === before) return false;
      notify('faculty');
      return true;
    },

    addAttendance: function ({ studentId, name, course, section, status }) {
      const sid = String(studentId || '').trim();
      const code = String(course || '').trim().toUpperCase();
      if (!sid || !code) return null;
      if (state.attendance.some((r) => r.studentId === sid && r.course === code)) return null;
      const rec = {
        studentId: sid,
        name: String(name || sid).trim(),
        course: code,
        section: String(section || '').trim(),
        status: status || 'Present'
      };
      state.attendance.unshift(rec);
      notify('attendance');
      return rec;
    },

    addGrade: function ({ studentId, name, course, midterm, final }) {
      const sid = String(studentId || '').trim();
      const code = String(course || '').trim().toUpperCase();
      if (!sid || !code) return null;
      if (state.grades.some((g) => g.studentId === sid && g.course === code)) return null;
      const midNum = midterm !== '' && midterm !== null && midterm !== undefined ? Number(parseFloat(midterm).toFixed(2)) : null;
      const finNum = final !== '' && final !== null && final !== undefined ? Number(parseFloat(final).toFixed(2)) : null;
      const rec = {
        studentId: sid,
        name: String(name || sid).trim(),
        course: code,
        midterm: midNum,
        final: finNum,
        remarks: finNum !== null ? (finNum <= 3.0 ? 'Passed' : 'Failed') : 'In Progress'
      };
      state.grades.unshift(rec);
      notify('grades');
      return rec;
    },

    deleteAttendance: function (studentId, courseCode) {
      const before = state.attendance.length;
      state.attendance = state.attendance.filter((r) => !(r.studentId === studentId && r.course === courseCode));
      if (state.attendance.length === before) return false;
      notify('attendance');
      return true;
    },

    deleteGrade: function (studentId, courseCode) {
      const before = state.grades.length;
      state.grades = state.grades.filter((g) => !(g.studentId === studentId && g.course === courseCode));
      if (state.grades.length === before) return false;
      notify('grades');
      return true;
    },

    deletePayment: function (orNumber) {
      const before = state.payments.length;
      state.payments = state.payments.filter((p) => p.orNumber !== orNumber);
      if (state.payments.length === before) return false;
      recomputeKpisAndChart();
      notify('payments');
      return true;
    },

    setCalendar: function (events) {
      if (!Array.isArray(events)) return;
      state.calendar = events;
      notify('calendar');
    },

    addProgram: function (code) {
      const clean = String(code || '').trim().toUpperCase();
      if (!clean) return false;
      const list = state.settings.programs || [];
      if (list.includes(clean)) return false;
      state.settings.programs = [...list, clean];
      notify('settings');
      return true;
    },

    removeProgram: function (code) {
      const list = state.settings.programs || [];
      if (list.length <= 1) return false;
      state.settings.programs = list.filter((p) => p !== code);
      notify('settings');
      return true;
    },

    addPaymentType: function (label) {
      const clean = String(label || '').trim();
      if (!clean) return false;
      const list = state.settings.paymentTypes || [];
      if (list.some((t) => t.toLowerCase() === clean.toLowerCase())) return false;
      state.settings.paymentTypes = [...list, clean];
      notify('settings');
      return true;
    },

    removePaymentType: function (label) {
      const list = state.settings.paymentTypes || [];
      if (list.length <= 1) return false;
      state.settings.paymentTypes = list.filter((t) => t !== label);
      notify('settings');
      return true;
    },

    addNotification: function ({ title, message, nav, studentId }) {
      const cleanTitle = String(title || '').trim();
      if (!cleanTitle) return null;
      const item = {
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: cleanTitle,
        message: String(message || '').trim(),
        nav: nav || '',
        studentId: studentId || ''
      };
      state.notifications = [item, ...(state.notifications || [])];
      notify('notifications');
      return item;
    },

    clearNotifications: function () {
      state.notifications = [];
      notify('notifications');
    },

    dismissNotification: function (id) {
      const before = (state.notifications || []).length;
      state.notifications = (state.notifications || []).filter((n) => n.id !== id);
      if (state.notifications.length === before) return false;
      notify('notifications');
      return true;
    },

    clearAllToCleanSlate: function () {
      const currentNav = state.activeNav;
      state = createInitialState(false);
      state.activeNav = currentNav || 'Overview';
      preImportSnapshot = null;
      savePersistedState(state);
      notify('import');
      return true;
    },

    resetForTests: function () {
      state = createInitialState(false);
      notify('reset');
    },

    getStorageKey
  };
})(typeof window !== 'undefined' ? window : globalThis);
