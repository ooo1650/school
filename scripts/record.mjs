// Records the demo's data from a running backend. See README.md. Never point this at real records:
// everything it saves is published.
import { mkdir, rm, writeFile } from 'node:fs/promises';
import NepaliDate from 'nepali-date-converter';

const API = process.env.API_URL ?? 'http://127.0.0.1:8020/api/v1';
const PASSWORD = process.env.DEMO_PASSWORD ?? 'Demo-Pass-2026';
const DATA = new URL('../src/demo/data/', import.meta.url);
const FILES = new URL('../public/demo-files/', import.meta.url);
const PEOPLE = ['admin', 'teacher', 'teacher2', 'accountant', 'librarian', 'student', 'parent'];
const LISTS = `academic-years terms holidays classes sections subjects class-subjects class-teachers
  teacher-assignments account-categories account-entries users certificates notices events
  notifications sms audit-logs grade-bands exams exam-subjects results fee-types fee-structures
  student-fees scholarships invoices payments fee-balances homework hostel-rooms hostel-stays
  inventory-items stock-movements leave-types leave-requests books book-loans salary-components
  staff-pay salaries payroll-runs payslips tasks staff departments designations staff-documents
  students guardians enrolments student-documents periods lessons substitutions vehicles bus-stops
  riders`.split(/\s+/);

const iso = (d) =>
  [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
const addDays = (day, n) => {
  const [y, m, d] = day.split('-').map(Number);
  return iso(new Date(y, m - 1, d + n));
};
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kathmandu' }).format(new Date());

/** The same twelve months the app's month picker offers. */
function months(display) {
  const [y, m, d] = today.split('-').map(Number);
  const bs = new NepaliDate(new Date(y, m - 1, d));
  const index = display === 'BS' ? bs.getYear() * 12 + bs.getMonth() : y * 12 + m - 1;
  const startOf = (i) =>
    display === 'BS'
      ? iso(new NepaliDate(Math.floor(i / 12), i % 12, 1).toJsDate())
      : iso(new Date(Math.floor(i / 12), i % 12, 1));
  return Array.from({ length: 12 }, (_, back) => ({
    start: startOf(index - back),
    end: addDays(startOf(index - back + 1), -1),
  }));
}

let running = 0;
const waiting = [];
/** At most eight requests at a time. */
async function limited(work) {
  if (running >= 8) await new Promise((go) => waiting.push(go));
  running++;
  try {
    return await work();
  } finally {
    running--;
    waiting.shift()?.();
  }
}

function client(token, school) {
  const headers = { 'X-Requested-With': 'XMLHttpRequest' };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (school) headers['X-School-ID'] = String(school);
  const send = (method, path, body) =>
    limited(() =>
      fetch(API + path, {
        method,
        headers: body ? { ...headers, 'Content-Type': 'application/json' } : headers,
        body: body && JSON.stringify(body),
      }),
    );
  return {
    /** Null when this account may not see it. */
    async get(path) {
      const response = await send('GET', path);
      if ([400, 403, 404].includes(response.status)) return null;
      if (!response.ok) throw new Error(`${response.status} ${path}`);
      return response.json();
    },
    async post(path, body) {
      const response = await send('POST', path, body);
      if (!response.ok) throw new Error(`${response.status} ${path} ${await response.text()}`);
      return response.json();
    },
    async file(path) {
      const response = await send('GET', path);
      return response.ok ? Buffer.from(await response.arrayBuffer()) : null;
    },
  };
}

async function signIn(email, school) {
  const { access } = await client().post('/auth/login/', { email, password: PASSWORD });
  return client(access, school);
}

async function all(api, path) {
  const rows = [];
  for (let page = 1; ; page++) {
    const data = await api.get(`${path}?page_size=200&page=${page}`);
    if (!data) return null;
    rows.push(...data.results);
    if (page >= data.total_pages) return rows;
  }
}

/** Fills in what the seed leaves for people to do, so today's screens aren't empty. */
async function prepare() {
  const admin = await signIn('admin@himal.example');
  if ((await all(admin, '/tasks/')).length) return;
  const mark = (rows) =>
    rows.map(({ id }, n) => ({
      id,
      status: n === 3 ? 'late' : id % 11 === 4 ? 'absent' : 'present',
    }));
  for (const { id: section } of await all(admin, '/sections/')) {
    const sheet = await admin.get(`/attendance/students/?section=${section}&date=${today}`);
    if (sheet.rows.length && !sheet.closed)
      await admin.post('/attendance/students/', { section, date: today, rows: mark(sheet.rows) });
  }
  const staff = await admin.get(`/attendance/staff/?date=${today}`);
  if (!staff.closed)
    await admin.post('/attendance/staff/', {
      date: today,
      rows: staff.rows.map(({ id }) => ({ id, status: 'present' })),
    });
  for (const [title, description, from, to] of [
    ['Science exhibition', 'Classes 8 to 10 show their projects in the hall.', 3, 3],
    ['Educational tour', 'Class 10 visits Bhaktapur.', 17, 18],
  ])
    await admin.post('/events/', {
      title,
      description,
      start_date: addDays(today, from),
      end_date: addDays(today, to),
    });
  for (const [student, kind] of [
    [1, 'study'],
    [2, 'character'],
  ])
    await admin.post('/certificates/', { student, kind, conduct: 'good' });
  const tasks = {
    admin: [
      ['Approve the leave request', 0],
      ['Call parents about overdue fees', 1],
      ['Plan Sports day', 7],
      ['Order new library books', null],
    ],
    teacher: [
      ['Check Class 8 homework', 0],
      ['Prepare the science quiz', 2],
    ],
    teacher2: [['Set the next Nepali exercise', 1]],
    accountant: [
      ['Send fee reminders', 0],
      ['Prepare the monthly summary', 3],
    ],
    librarian: [['Follow up overdue books', 0]],
    student: [['Finish the English exercise', 1]],
    parent: [['Pay this month’s fees', 4]],
  };
  for (const [person, list] of Object.entries(tasks)) {
    const api = await signIn(`${person}@himal.example`);
    for (const [title, days] of list)
      await api.post('/tasks/', { title, date: days === null ? null : addDays(today, days) });
  }
}

/** Signed links stop working and may point at personal photos, so none are kept. */
const clean = (value) =>
  JSON.parse(
    JSON.stringify(value, (key, item) => {
      if (key === 'ip_address') return null;
      if (typeof item === 'string' && item.includes('/api/v1/files/')) return null;
      return item;
    }),
  );

async function record(api) {
  const session = await api.get('/auth/session/');
  const lists = {};
  const details = {};
  const exact = {};
  const keep = async (path, params) => {
    const query = params ? `?${new URLSearchParams(params)}` : '';
    const data = await api.get(path + query);
    if (data) exact[path + query] = data;
  };
  await Promise.all([
    ...LISTS.map(async (name) => {
      const rows = await all(api, `/${name}/`);
      if (rows) lists[`/${name}/`] = rows;
    }),
    (async () => {
      const rows = await all(api, '/platform/schools/');
      if (rows) lists['/platform/schools/'] = rows;
    })(),
    ...session.roles.map((role) => keep('/dashboard/', { role })),
    keep('/notifications/unread/'),
    keep('/leave-requests/balance/'),
    keep('/school/settings/'),
    keep('/school/modules/'),
    keep('/reports/'),
  ]);
  if (!session.school) return clean({ session, lists, details, exact, calendar: [], sheets: {} });

  const can = (permission) => session.permissions.includes(permission);
  const spans = months(session.school.date_display);
  const classes = lists['/classes/'] ?? [];
  const reports = exact['/reports/'] ?? [];
  const calendar = new Map();
  const sheets = {};
  await Promise.all([
    ...(lists['/students/'] ?? []).flatMap(({ id }) => [
      api.get(`/students/${id}/`).then((row) => row && (details[`/students/${id}/`] = row)),
      keep(`/attendance/students/${id}/`),
    ]),
    ...(can('accounting.manage') ? spans : []).map((span) => keep('/accounts/summary/', span)),
    ...reports.flatMap(({ code, filters }) =>
      (filters.includes('period') ? spans : [{}]).flatMap((span) =>
        (filters.includes('class') ? [null, ...classes] : [null]).map((c) =>
          keep(`/reports/${code}/`, { ...span, ...(c && { school_class: c.id }) }),
        ),
      ),
    ),
    ...((can('exams.enter_marks') && lists['/exam-subjects/']) || []).flatMap((paper) =>
      (lists['/sections/'] ?? [])
        .filter((s) => s.school_class === paper.school_class)
        .map((s) => keep('/marks/', { exam_subject: paper.id, section: s.id })),
    ),
    // Half a year each way. The API gives 62 days at a time.
    ...[-3, -2, -1, 0, 1, 2].map(async (n) => {
      const start = addDays(today, n * 60);
      const items = await api.get(`/calendar/?start=${start}&end=${addDays(start, 59)}`);
      for (const item of items ?? [])
        calendar.set(`${item.kind}-${item.id}-${item.start_date}`, item);
    }),
    ...Array.from({ length: 45 }, (_, n) => addDays(today, -n)).flatMap((date) => [
      ...((can('attendance.mark') && lists['/sections/']) || []).map(async ({ id }) => {
        const path = `/attendance/students/?section=${id}&date=${date}`;
        const sheet = await api.get(path);
        if (sheet) sheets[path] = sheet;
      }),
      ...(can('attendance.staff') ? [`/attendance/staff/?date=${date}`] : []).map(async (path) => {
        const sheet = await api.get(path);
        if (sheet) sheets[path] = sheet;
      }),
    ]),
  ]);
  return clean({ session, lists, details, exact, calendar: [...calendar.values()], sheets });
}

/** Printable files, made by the backend and served as they are. */
async function recordFiles(api, account, seen) {
  const { lists, session } = account;
  const [month] = months(session.school.date_display);
  const id = session.school.id;
  const ids = (list) => (lists[list] ?? []).map((row) => row.id);
  const jobs = [
    ...ids('/invoices/').map((n) => [`/invoices/${n}/pdf/`]),
    ...ids('/payments/').map((n) => [`/payments/${n}/receipt/`]),
    ...ids('/results/').map((n) => [`/results/${n}/report-card/`]),
    ...ids('/certificates/').map((n) => [`/certificates/${n}/pdf/`]),
    ...ids('/payslips/').map((n) => [`/payslips/${n}/pdf/`]),
    ...ids('/sections/').map((n) => ['/id-cards/', { section: n }]),
    ...ids('/exams/').flatMap((exam) => [
      ...ids('/sections/').map((n) => [`/exams/${exam}/admit-cards/`, { section: n }]),
      ...ids('/classes/').map((n) => [`/exams/${exam}/ledger/`, { school_class: n }]),
    ]),
    ['/accounts/summary/pdf/', month],
    ...(account.exact['/reports/'] ?? []).flatMap(({ code, filters }) =>
      (filters.includes('class') ? [null, ...ids('/classes/')] : [null]).map((n) => [
        `/reports/${code}/`,
        {
          ...(filters.includes('period') && month),
          ...(n && { school_class: n }),
          output: 'pdf',
        },
      ]),
    ),
  ];
  await Promise.all(
    jobs.map(async ([path, params]) => {
      const key = path + (params ? `?${new URLSearchParams(params)}` : '');
      const data = await api.file(key);
      if (!data) return;
      const name = `${id}${key.replace(/[^a-z0-9]+/gi, '-').replace(/-$/, '')}.pdf`;
      seen[`${id}:${key}`] = name;
      await writeFile(new URL(name, FILES), data);
    }),
  );
}

console.time('recorded');
await prepare();
await Promise.all([DATA, FILES].map((dir) => rm(dir, { recursive: true, force: true })));
await Promise.all([DATA, FILES].map((dir) => mkdir(dir, { recursive: true })));
const save = (name, data) => writeFile(new URL(`${name}.json`, DATA), JSON.stringify(data));

const owner = await signIn('owner@demo.example');
const platform = await record(owner);
await save('owner', platform);
const files = {};
for (const { id } of platform.lists['/platform/schools/']) {
  const api = await signIn('owner@demo.example', id);
  const account = await record(api);
  await save(`owner-${id}`, account);
  await recordFiles(api, account, files);
}
await Promise.all(
  PEOPLE.map(async (person) => save(person, await record(await signIn(`${person}@himal.example`)))),
);
await save('files', files);
await save('meta', { recordedAt: new Date().toISOString() });
console.timeEnd('recorded');
