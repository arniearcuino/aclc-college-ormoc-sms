/**
 * Data Service Layer
 * Routes calls to ACLC.db when API_BASE_URL is configured in .env,
 * otherwise delegates cleanly to ACLC.store.
 */
(function (global) {
  'use strict';

  const ACLC = (global.ACLC = global.ACLC || {});

  const COL_HEADER_PALETTE = [
    '#0A1D42', // Navy
    '#C82333', // Crimson
    '#1D4ED8', // Royal Blue
    '#047857', // Emerald
    '#B45309', // Amber
    '#4338CA', // Indigo
    '#0F766E', // Teal
    '#334155', // Slate
    '#6D28D9', // Plum
    '#BE123C'  // Rose
  ];

  function buildExcelWorkbook(sheetDefs) {
    const esc = ACLC.utils.escapeHtml;
    const { settings } = ACLC.store.getState();
    const termLabel = `AY ${settings.academicYear} · ${settings.semester}`;

    const xmlRow = (cells, perColStyles) => `<Row>${cells.map((val, i) => {
      const isNum = typeof val === 'number';
      const type = isNum ? 'Number' : 'String';
      const styleId = Array.isArray(perColStyles) ? perColStyles[i] : perColStyles;
      const styleAttr = styleId ? ` ss:StyleID="${styleId}"` : '';
      return `<Cell${styleAttr}><Data ss:Type="${type}">${isNum ? val : esc(String(val ?? ''))}</Data></Cell>`;
    }).join('')}</Row>`;

    const sheets = sheetDefs.map(({ name, headers, rows, widths }) => {
      const cols = (widths || headers.map(() => 130)).map((w) => `<Column ss:Width="${w}"/>`).join('');
      const brandRow = `<Row ss:Height="26"><Cell ss:MergeAcross="${Math.max(0, headers.length - 1)}" ss:StyleID="BrandBanner"><Data ss:Type="String">${esc(`ACLC COLLEGE ORMOC CITY — ${name} (${termLabel})`)}</Data></Cell></Row>`;
      const headerStyles = headers.map((_, idx) => `ColHdr${idx % COL_HEADER_PALETTE.length}`);
      const body = [brandRow, xmlRow(headers, headerStyles), ...rows.map((r) => xmlRow(r))].join('');
      return `<Worksheet ss:Name="${esc(name)}"><Table>${cols}${body}</Table></Worksheet>`;
    });

    const colStyles = COL_HEADER_PALETTE.map((hex, idx) =>
      `<Style ss:ID="ColHdr${idx}"><Font ss:Bold="1" ss:Color="#FFFFFF"/><Interior ss:Color="${hex}" ss:Pattern="Solid"/></Style>`
    ).join('');

    return [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<?mso-application progid="Excel.Sheet"?>',
      '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">',
      '<Styles>',
      '<Style ss:ID="BrandBanner"><Font ss:Bold="1" ss:Size="12" ss:Color="#FFFFFF"/><Interior ss:Color="#071A3E" ss:Pattern="Solid"/><Alignment ss:Vertical="Center"/></Style>',
      colStyles,
      '</Styles>',
      ...sheets,
      '</Workbook>'
    ].join('');
  }

  function getSheetDefinitions() {
    const state = ACLC.store.getState();
    return {
      'Campus Summary': {
        name: 'Campus Summary',
        headers: ['Metric', 'Value'],
        widths: [200, 200],
        rows: [
          ['Campus', 'ACLC College Ormoc City'],
          ['Academic Term', `${state.settings.academicYear} · ${state.settings.semester}`],
          ['Total Registered Students', state.kpis.totalStudents],
          ['Enrolled This Semester', state.kpis.enrolledThisSemester],
          ['Pending Applications', state.kpis.pendingApplications],
          ['Outstanding Tuition Balance', ACLC.utils.formatPeso(state.kpis.outstandingBalance)]
        ]
      },
      Students: {
        name: 'Students',
        headers: ['id', 'name', 'program', 'year', 'section', 'email', 'status', 'withdrawnDate'],
        widths: [110, 180, 75, 85, 90, 190, 95, 130],
        rows: state.students.map((s) => [s.id, s.name, s.program, s.year, s.section, s.email, s.status, s.withdrawnDate || ''])
      },
      Applications: {
        name: 'Applications',
        headers: ['name', 'id', 'program', 'date', 'status'],
        widths: [180, 110, 80, 110, 100],
        rows: state.applications.map((a) => [a.name, a.id, a.program, a.date, a.status])
      },
      Courses: {
        name: 'Courses',
        headers: ['code', 'title', 'program', 'units', 'section', 'schedule', 'room', 'instructor', 'enrolled', 'capacity'],
        widths: [80, 190, 75, 55, 85, 130, 80, 140, 70, 70],
        rows: state.courses.map((c) => [c.code, c.title, c.program, c.units, c.section, c.schedule, c.room, c.instructor, c.enrolled, c.capacity])
      },
      Faculty: {
        name: 'Faculty',
        headers: ['id', 'name', 'department', 'designation', 'loadUnits', 'email', 'status'],
        widths: [85, 160, 100, 130, 75, 190, 85],
        rows: state.faculty.map((f) => [f.id, f.name, f.department, f.designation, f.loadUnits, f.email, f.status])
      },
      Attendance: {
        name: 'Attendance',
        headers: ['studentId', 'name', 'course', 'section', 'status'],
        widths: [110, 180, 80, 85, 90],
        rows: state.attendance.map((a) => [a.studentId, a.name, a.course, a.section, a.status])
      },
      Grades: {
        name: 'Grades',
        headers: ['studentId', 'name', 'course', 'prelim', 'midterm', 'prefinal', 'final', 'remarks'],
        widths: [110, 180, 80, 75, 75, 75, 75, 95],
        rows: state.grades.map((g) => [g.studentId, g.name, g.course, g.prelim ?? '', g.midterm ?? '', g.prefinal ?? '', g.final ?? '', g.remarks])
      },
      Payments: {
        name: 'Payments',
        headers: ['orNumber', 'studentId', 'studentName', 'type', 'examPeriod', 'amount', 'date', 'status'],
        widths: [115, 110, 180, 130, 95, 90, 110, 90],
        rows: state.payments.map((p) => [p.orNumber, p.studentId, p.studentName, p.type, p.examPeriod || 'Prelim', p.amount, p.date, p.status])
      },
      Calendar: {
        name: 'Calendar',
        headers: ['month', 'day', 'title', 'range'],
        widths: [80, 65, 220, 160],
        rows: (state.calendar || []).map((ev) => [ev.month, ev.day, ev.title, ev.range])
      }
    };
  }

  ACLC.api = {
    createStudentApplication: async function (payload) {
      if (ACLC.db && ACLC.db.isConnected()) {
        await ACLC.db.request('/applications', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
      }
      return ACLC.store.addStudentApplication(payload);
    },

    setApplicationStatus: async function (id, status) {
      if (ACLC.db && ACLC.db.isConnected()) {
        await ACLC.db.request(`/applications/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          body: JSON.stringify({ status })
        });
      }
      return ACLC.store.updateApplicationStatus(id, status);
    },

    recordPayment: async function (payload) {
      if (ACLC.db && ACLC.db.isConnected()) {
        await ACLC.db.request('/payments', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
      }
      return ACLC.store.recordPayment(payload);
    },

    exportApplicationsCsv: function () {
      const state = ACLC.store.getState();
      const esc = ACLC.utils.escapeCsvCell;
      const headers = ['Student Name', 'Student ID', 'Program', 'Date Applied', 'Status'];
      const rows = state.applications.map((a) => [
        esc(a.name),
        esc(a.id),
        esc(a.program),
        esc(a.date),
        esc(a.status)
      ]);
      return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    },

    exportRegistrarExcel: function () {
      const defs = getSheetDefinitions();
      return buildExcelWorkbook(Object.values(defs));
    },

    exportSingleSheetExcel: function (sheetName) {
      const defs = getSheetDefinitions();
      const target = defs[sheetName];
      if (!target) return '';
      return buildExcelWorkbook([target]);
    },

    fetchAcademicCalendar: async function () {
      if (!ACLC.env || !ACLC.env.hasCalendarApi || !ACLC.env.hasCalendarApi()) {
        return { ok: false, offline: true, events: ACLC.store.getState().calendar };
      }

      const mapGoogleItems = (items) => (items || []).map((ev) => {
        const rawStart = (ev.start && (ev.start.dateTime || ev.start.date)) || ev.date || '';
        const d = rawStart ? new Date(rawStart) : null;
        const valid = d && !Number.isNaN(d.getTime());
        return {
          month: ev.month || (valid ? d.toLocaleDateString('en-US', { month: 'short' }).toUpperCase() : 'TBD'),
          day: ev.day || (valid ? String(d.getDate()) : '—'),
          title: ev.title || ev.summary || 'Academic Event',
          range: ev.range || (valid ? d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '')
        };
      });

      try {
        let url = '';
        if (ACLC.env.GOOGLE_APPS_SCRIPT_CALENDAR_URL) {
          url = ACLC.env.GOOGLE_APPS_SCRIPT_CALENDAR_URL;
        } else {
          const calId = encodeURIComponent(ACLC.env.GOOGLE_CALENDAR_ID);
          const apiKey = encodeURIComponent(ACLC.env.GOOGLE_CALENDAR_API_KEY);
          const timeMin = encodeURIComponent(new Date().toISOString());
          url = `https://www.googleapis.com/calendar/v3/calendars/${calId}/events?key=${apiKey}&singleEvents=true&orderBy=startTime&timeMin=${timeMin}&maxResults=10`;
        }

        const res = await fetch(url);
        if (!res.ok) return { ok: false, status: res.status, events: ACLC.store.getState().calendar };
        const data = await res.json();
        const rawList = Array.isArray(data) ? data : (data.items || data.events || []);
        const mapped = mapGoogleItems(rawList);
        ACLC.store.setCalendar(mapped);
        return { ok: true, events: mapped };
      } catch (err) {
        return { ok: false, error: err && err.message ? err.message : 'Calendar sync failed', events: ACLC.store.getState().calendar };
      }
    },

    parseExcelWorkbook: function (xmlText) {
      const unescapeXml = (str) => String(str || '')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&amp;/g, '&');

      const result = {};
      const wsRegex = /<Worksheet\b[^>]*ss:Name="([^"]+)"[^>]*>([\s\S]*?)<\/Worksheet>/gi;
      let wsMatch;
      while ((wsMatch = wsRegex.exec(xmlText)) !== null) {
        const sheetName = unescapeXml(wsMatch[1]).trim();
        const sheetBody = wsMatch[2];
        const rows = [];
        const rowRegex = /<Row\b[^>]*>([\s\S]*?)<\/Row>/gi;
        let rowMatch;
        while ((rowMatch = rowRegex.exec(sheetBody)) !== null) {
          const cells = [];
          const cellRegex = /<Cell\b([^>]*)>([\s\S]*?)<\/Cell>/gi;
          let cellMatch;
          while ((cellMatch = cellRegex.exec(rowMatch[1])) !== null) {
            const attrs = cellMatch[1];
            const idxMatch = /ss:Index="(\d+)"/i.exec(attrs);
            if (idxMatch) {
              const targetIdx = parseInt(idxMatch[1], 10) - 1;
              while (cells.length < targetIdx) cells.push('');
            }
            const dataMatch = /<Data\b[^>]*>([\s\S]*?)<\/Data>/i.exec(cellMatch[2]);
            cells.push(dataMatch ? unescapeXml(dataMatch[1]).trim() : '');
          }
          if (cells.some((c) => c !== '')) rows.push(cells);
        }
        if (rows.length >= 1 && String(rows[0][0] || '').startsWith('ACLC COLLEGE ORMOC CITY')) {
          rows.shift();
        }
        if (rows.length >= 2) {
          const headers = rows[0].map((h) => h.trim());
          result[sheetName] = rows.slice(1).map((r) => {
            const obj = {};
            headers.forEach((h, i) => { if (h) obj[h] = r[i] !== undefined ? r[i] : ''; });
            return obj;
          });
        }
      }
      return result;
    },

    previewExcelWorkbook: function (xmlText) {
      const sheets = ACLC.api.parseExcelWorkbook(xmlText);
      const toNum = (v, fallback = 0) => (v === '' || v === null || v === undefined ? fallback : Number(v));
      const normStudStatus = (v) => {
        const s = String(v || '').trim().toLowerCase();
        if (s === 'withdraw' || s === 'withdrawn' || s === 'dropped' || s === 'left') return 'Withdrawn';
        if (s === 'incomplete') return 'Incomplete';
        if (s === 'pending' || s === 'for review') return 'Pending';
        return 'Enrolled';
      };
      const normAppStatus = (v) => {
        const s = String(v || '').trim().toLowerCase();
        if (s === 'approved' || s === 'cleared' || s === 'enrolled') return 'Approved';
        if (s === 'incomplete') return 'Incomplete';
        return 'For Review';
      };
      const normFacStatus = (v) => (String(v || '').trim().toLowerCase().includes('leave') ? 'On Leave' : 'Active');
      const normAttStatus = (v) => {
        const s = String(v || '').trim().toLowerCase();
        if (s === 'l' || s === 'late') return 'Late';
        if (s === 'a' || s === 'absent') return 'Absent';
        return 'Present';
      };
      const normPayStatus = (v) => {
        const s = String(v || '').trim().toLowerCase();
        if (s === 'pending' || s === 'unpaid' || s === 'not paid') return 'Pending';
        return 'Cleared';
      };

      const mapped = {
        students: (sheets.Students || []).map((s) => {
          const status = normStudStatus(s.status);
          const rec = { ...s, status };
          if (status === 'Withdrawn') {
            rec.withdrawnDate = s.withdrawnDate || new Date().toISOString();
          } else {
            delete rec.withdrawnDate;
          }
          return rec;
        }),
        applications: (sheets.Applications || []).map((a) => ({ ...a, status: normAppStatus(a.status) })),
        courses: (sheets.Courses || []).map((c) => ({
          ...c,
          units: toNum(c.units, 3),
          enrolled: toNum(c.enrolled, 0),
          capacity: toNum(c.capacity, 45)
        })),
        faculty: (sheets.Faculty || []).map((f) => ({
          ...f,
          loadUnits: toNum(f.loadUnits, 0),
          status: normFacStatus(f.status)
        })),
        attendance: (sheets.Attendance || []).map((a) => ({ ...a, status: normAttStatus(a.status) })),
        grades: (sheets.Grades || []).map((g) => {
          const prelim = g.prelim === '' || g.prelim === undefined ? null : toNum(g.prelim, null);
          const midterm = g.midterm === '' || g.midterm === undefined ? null : toNum(g.midterm, null);
          const prefinal = g.prefinal === '' || g.prefinal === undefined ? null : toNum(g.prefinal, null);
          const final = g.final === '' || g.final === undefined ? null : toNum(g.final, null);
          let remarks = String(g.remarks || '').trim();
          if (!remarks) {
            remarks = final !== null ? (final <= 3.0 ? 'Passed' : 'Failed') : 'In Progress';
          }
          return { ...g, prelim, midterm, prefinal, final, remarks };
        }),
        payments: (sheets.Payments || []).map((p) => ({
          ...p,
          examPeriod: String(p.examPeriod || '').trim() || 'Prelim',
          amount: toNum(p.amount, 0),
          status: normPayStatus(p.status)
        })),
        calendar: (sheets.Calendar || sheets['Academic Calendar'] || []).map((ev) => ({
          month: String(ev.month || '').trim().toUpperCase(),
          day: String(ev.day || '').trim(),
          title: String(ev.title || '').trim(),
          range: String(ev.range || '').trim()
        })).filter((ev) => ev.title)
      };

      const state = ACLC.store.getState();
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
      const summary = {};
      let totalNew = 0;
      let totalDuplicates = 0;
      Object.keys(keyFns).forEach((key) => {
        const rows = mapped[key] || [];
        if (rows.length === 0) return;
        const getKey = keyFns[key];
        const existing = new Set((state[key] || []).map(getKey));
        let newCount = 0;
        let dupCount = 0;
        rows.forEach((r) => {
          const k = getKey(r);
          if (!k || existing.has(k)) dupCount += 1;
          else { existing.add(k); newCount += 1; }
        });
        summary[key] = { newCount, dupCount };
        totalNew += newCount;
        totalDuplicates += dupCount;
      });
      return { mapped, summary, totalNew, totalDuplicates };
    },

    importExcelWorkbook: async function (xmlText) {
      const { mapped } = ACLC.api.previewExcelWorkbook(xmlText);
      const importRes = ACLC.store.importWorkbookData(mapped);
      let syncedRemote = false;
      if (ACLC.db && ACLC.db.isConnected()) {
        const res = await ACLC.db.request('/import', {
          method: 'POST',
          body: JSON.stringify({ tables: mapped })
        });
        syncedRemote = Boolean(res && res.ok);
      } else if (ACLC.db && ACLC.db.isSupabaseConnected && ACLC.db.isSupabaseConnected()) {
        syncedRemote = await ACLC.db.pushTablesToSupabase(mapped);
      }
      const result = {
        ok: true,
        counts: importRes.added,
        skipped: importRes.skipped,
        totalAdded: importRes.totalAdded,
        totalSkipped: importRes.totalSkipped,
        canRevert: importRes.canRevert,
        syncedRemote
      };
      ACLC._lastImportResult = result;
      return result;
    },

    parseGmailEnrollmentSubject: function (subject, fallbackName, bodyText) {
      const prefix = (ACLC.env && ACLC.env.GMAIL_SUBJECT_PREFIX) || '[ACLC-ENROLL]';
      const barePrefix = prefix.replace(/^\[|\]$/g, '');
      const raw = String(subject || '').trim();
      let rest = '';
      if (raw.toUpperCase().startsWith(prefix.toUpperCase())) {
        rest = raw.slice(prefix.length).trim();
      } else if (barePrefix && raw.toUpperCase().startsWith(barePrefix.toUpperCase())) {
        rest = raw.slice(barePrefix.length).trim();
      } else {
        return null;
      }

      const knownPrograms = (ACLC.store.getState().settings.programs || ['BSIT', 'BSBA', 'BSED']).map((p) => String(p).toUpperCase());
      let program = knownPrograms[0] || 'BSIT';
      let name = fallbackName || 'New Applicant';
      let yearNum = 1;
      let sectionLetter = '';

      const stripEdgeSyms = (s) => String(s || '').replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, '');

      // Match degree code with optional -2 / -2B suffix (e.g., BSCS, BSIT-2, BSBA-2B)
      const parseProgToken = (tok) => {
        const clean = stripEdgeSyms(tok).toUpperCase();
        const m = clean.match(/^([A-Z]{2,8})(?:-([1-4])([A-Z]?))?$/);
        if (!m) return null;
        const base = m[1];
        const isKnown = knownPrograms.includes(base);
        const looksLikeDegree = /^(?:BS[A-Z]{1,6}|BA[A-Z]{1,5}|AB[A-Z]{1,5}|BE[A-Z]{1,5}|ACT|BTVTED)$/.test(base);
        if (!isKnown && !looksLikeDegree) return null;
        return { base, yr: m[2] ? Number(m[2]) : 1, sec: m[3] || '' };
      };

      // Check structured body fields if present (Name: ..., Program: ...)
      const bodyStr = String(bodyText || '');
      const bodyProgMatch = bodyStr.match(/^\s*(?:program|course)\s*[:\-]\s*([A-Za-z0-9_-]+)/im);
      const bodyNameMatch = bodyStr.match(/^\s*(?:name|student|applicant)\s*[:\-]\s*([^\r\n]+)/im);

      // 1. Try explicit delimiters (-, –, |, :) or comma-separated Program, Name (preserving -2B on course token)
      const delimParts = rest.split(/\s*(?:[|:]|,(?=\s*[A-Za-z])|\s+[-–]\s+)\s*/).filter(Boolean);
      const progIdx = delimParts.findIndex((p) => Boolean(parseProgToken(p)));
      if (progIdx !== -1) {
        const parsedTok = parseProgToken(delimParts[progIdx]);
        program = parsedTok.base;
        yearNum = parsedTok.yr;
        sectionLetter = parsedTok.sec;
        const remaining = delimParts.filter((_, i) => i !== progIdx).join(', ').replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, '').trim();
        if (remaining) name = remaining;
      } else {
        // 2. Space-separated fallback: e.g. "BSCS-2B Lawrence Cortes" or "BSIT Lawrence Cortes"
        const words = rest.split(/\s+/).filter(Boolean);
        if (words.length >= 2) {
          const firstTok = parseProgToken(words[0]);
          const lastTok = parseProgToken(words[words.length - 1]);
          if (firstTok) {
            program = firstTok.base;
            yearNum = firstTok.yr;
            sectionLetter = firstTok.sec;
            name = words.slice(1).join(' ').replace(/^[^A-Za-z0-9]+/, '').trim() || name;
          } else if (lastTok) {
            program = lastTok.base;
            yearNum = lastTok.yr;
            sectionLetter = lastTok.sec;
            name = words.slice(0, -1).join(' ').replace(/[^A-Za-z0-9]+$/, '').trim() || name;
          } else if (rest) {
            name = rest;
          }
        } else if (rest) {
          name = rest;
        }
      }

      if (bodyProgMatch) {
        const bTok = parseProgToken(bodyProgMatch[1]);
        if (bTok) {
          program = bTok.base;
          if (bTok.yr) yearNum = bTok.yr;
          if (bTok.sec) sectionLetter = bTok.sec;
        }
      }
      if (bodyNameMatch && bodyNameMatch[1].trim()) {
        name = bodyNameMatch[1].trim();
      }

      return { name, program, yearNum, sectionLetter, status: 'For Review' };
    },

    fetchGmailApplications: async function () {
      if (!ACLC.env || !ACLC.env.hasGmailApi || !ACLC.env.hasGmailApi()) {
        return { ok: false, offline: true, imported: 0 };
      }
      try {
        const userEmail = (typeof global.sessionStorage !== 'undefined' && global.sessionStorage.getItem('aclc_registrar_user')) || '';
        const base = ACLC.env.GOOGLE_APPS_SCRIPT_GMAIL_URL;
        const sep = base.includes('?') ? '&' : '?';
        const url = userEmail ? `${base}${sep}email=${encodeURIComponent(userEmail)}` : base;
        const res = await fetch(url);
        if (!res.ok) return { ok: false, status: res.status, imported: 0 };
        const data = await res.json();
        if (data && data.ok === false) return { ok: false, error: data.error, imported: 0 };
        const messages = Array.isArray(data) ? data : (data.messages || data.items || []);
        let imported = 0;
        let duplicatesSkipped = 0;
        const normName = (v) => String(v || '').trim().toLowerCase().replace(/\s+/g, ' ');
        const extractEmail = (v) => {
          const s = String(v || '').trim().toLowerCase();
          const m = s.match(/<([^>]+)>/);
          return (m ? m[1] : s).trim();
        };
        messages.forEach((msg) => {
          const parsed = ACLC.api.parseGmailEnrollmentSubject(msg.subject, msg.name || msg.from, msg.body);
          if (parsed) {
            const st = ACLC.store.getState();
            const targetName = normName(parsed.name);
            const targetProg = String(parsed.program || '').trim().toUpperCase();
            const senderEmail = extractEmail(msg.from);
            // Deduplicate only if same name + program AND same sender email (if sender email is known)
            const existingMatch =
              (st.applications || []).find((a) => {
                const sameIdentity = normName(a.name) === targetName && String(a.program || '').trim().toUpperCase() === targetProg;
                if (!sameIdentity) return false;
                const prevSender = extractEmail(a.emailFrom);
                return !senderEmail || !prevSender || prevSender === senderEmail;
              }) ||
              (st.students || []).find((s) => {
                const sameIdentity = normName(s.name) === targetName && String(s.program || '').trim().toUpperCase() === targetProg;
                if (!sameIdentity) return false;
                const linkedApp = (st.applications || []).find((a) => a.id === s.id);
                const prevSender = extractEmail((linkedApp && linkedApp.emailFrom) || '');
                return !senderEmail || !prevSender || prevSender === senderEmail;
              });

            if (existingMatch) {
              duplicatesSkipped += 1;
              ACLC.store.addNotification({
                title: `Duplicate ${targetProg} Email Skipped`,
                message: `${existingMatch.name} (${existingMatch.id}) is already in the system — 100% match skipped.`,
                nav: 'Enrollment',
                studentId: existingMatch.id
              });
              return;
            }

            const created = ACLC.store.addStudentApplication({
              ...parsed,
              notes: String(msg.body || '').trim(),
              emailFrom: String(msg.from || '').trim()
            });
            if (created) {
              imported += 1;
              ACLC.store.addNotification({
                title: `New ${created.program} Application (Gmail)`,
                message: `${created.name} submitted via email (${created.id}).`,
                nav: 'Enrollment',
                studentId: created.id
              });
            }
          }
        });
        return { ok: true, imported, duplicatesSkipped };
      } catch (err) {
        return { ok: false, error: err && err.message ? err.message : 'Gmail sync failed', imported: 0 };
      }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
