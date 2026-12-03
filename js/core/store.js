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
    state.kpis.pendingApplications = state.applications.filter((a) => a.status === 'For Review' || a.status === 'Incomplete').length;
    state.kpis.outstandingBalance = state.payments
      .filter((p) => p.status !== 'Cleared')
      .reduce((sum, p) => sum + Number(p.amount || 0), 0);

    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const buckets = {};
    months.forEach((m) => { buckets[m] = { m, e: 0, w: 0 }; });
    state.applications.forEach((app) => {
      const d = app.date ? new Date(app.date) : null;
      const mName = d && !Number.isNaN(d.getTime()) ? months[d.getMonth()] : months[new Date().getMonth()];
      if (app.status === 'Approved') buckets[mName].e += 1;
      else buckets[mName].w += 1;
    });
    const appIds = new Set(state.applications.map((a) => a.id));
    const curMonth = months[new Date().getMonth()];
    state.students.forEach((s) => {
      if (!appIds.has(s.id)) {
        if (s.status === 'Enrolled' || s.status === 'Approved') buckets[curMonth].e += 1;
        else buckets[curMonth].w += 1;
      }
    });
    state.enrollmentDatasets = state.enrollmentDatasets || {};
    state.enrollmentDatasets[state.settings.academicYear] = months.map((m) => buckets[m]);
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

    addStudentApplication: function ({ name, program, status }) {
      const cleanName = String(name || '').trim();
      if (!cleanName) return null;

      const newId = `2025-${String(state.nextStudentSeq++).padStart(6, '0')}`;
      const today = new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });

      const appRecord = { name: cleanName, id: newId, program, date: today, status };
      state.applications.unshift(appRecord);

      state.students.unshift({
        id: newId,
        name: cleanName,
        program,
        year: '1st Year',
        section: `${program}-1A`,
        email: `${newId.toLowerCase()}@aclc-ormoc.edu.ph`,
        status: status === 'Approved' ? 'Enrolled' : status
      });

      state.kpis.totalStudents += 1;
      if (status === 'For Review' || status === 'Incomplete') {
        state.kpis.pendingApplications += 1;
      } else if (status === 'Approved') {
        state.kpis.enrolledThisSemester += 1;
      }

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

      notify('applications');
      return true;
    },

    updateAttendanceStatus: function (studentId, courseCode, newStatus) {
      const row = state.attendance.find(
        (r) => r.studentId === studentId && r.course === courseCode
      );
      if (!row) return false;
      row.status = newStatus;
      notify('attendance');
      return true;
    },

    updateGrade: function (studentId, courseCode, finalGrade) {
      const row = state.grades.find(
        (g) => g.studentId === studentId && g.course === courseCode
      );
      if (!row) return false;
      const num = parseFloat(finalGrade);
      if (Number.isNaN(num) || num < 1.0 || num > 5.0) return false;
      row.final = Number(num.toFixed(2));
      row.remarks = row.final <= 3.0 ? 'Passed' : 'Failed';
      notify('grades');
      return true;
    },

    recordPayment: function ({ studentId, studentName, type, amount }) {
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
        amount: numericAmount,
        date: today,
        status: 'Cleared'
      };
      state.payments.unshift(payment);
      state.kpis.outstandingBalance = Math.max(0, state.kpis.outstandingBalance - numericAmount);
      notify('payments');
      return payment;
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
        enrollmentDatasets: state.enrollmentDatasets
      });

      const keyFns = {
        students: (r) => r.id,
        applications: (r) => r.id,
        courses: (r) => r.code,
        faculty: (r) => r.id,
        attendance: (r) => `${r.studentId}::${r.course}`,
        grades: (r) => `${r.studentId}::${r.course}`,
        payments: (r) => r.orNumber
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
      Object.assign(s, updates);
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

    deleteCourse: function (code) {
      const before = state.courses.length;
      state.courses = state.courses.filter((c) => c.code !== code);
      if (state.courses.length === before) return false;
      notify('import');
      return true;
    },

    deleteFaculty: function (id) {
      const before = state.faculty.length;
      state.faculty = state.faculty.filter((f) => f.id !== id);
      if (state.faculty.length === before) return false;
      notify('import');
      return true;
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

    addNotification: function ({ title, message }) {
      const cleanTitle = String(title || '').trim();
      if (!cleanTitle) return null;
      const item = {
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: cleanTitle,
        message: String(message || '').trim()
      };
      state.notifications = [item, ...(state.notifications || [])];
      notify('notifications');
      return item;
    },

    clearNotifications: function () {
      state.notifications = [];
      notify('notifications');
    },

    resetForTests: function () {
      state = createInitialState(false);
      notify('reset');
    },

    getStorageKey
  };
})(typeof window !== 'undefined' ? window : globalThis);
