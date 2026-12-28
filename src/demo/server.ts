import { accounts } from './accounts';
import { ACTIONS, calendar, create, notInDemo, remove, update, whyClosed } from './actions';
import files from './data/files.json';
import { catchUp, publish, publishSheet } from './shared';
import {
  DemoError,
  figures,
  find,
  list,
  money,
  normalise,
  open,
  page,
  today,
  touch,
  type Row,
  type Sheet,
  type State,
} from './store';

/*
 * Answers the app's API calls inside the browser, from recorded data. It takes the place of
 * fetch() in src/lib/api.ts, so every screen runs unchanged and nothing leaves the visitor's
 * computer.
 */

const SIGNED_IN = 'demo-account';
const PRINTED = new Map(Object.entries(files).map(([key, name]) => [normalise(key), name]));

const json = (data: unknown, status = 200) => Response.json(data, { status });
const empty = () => new Response(null, { status: 204 });
const fail = (status: number, message: string, fields: unknown = null) =>
  json({ error: { code: 'demo', message, fields } }, status);

function attachment(body: BodyInit, name: string) {
  return new Response(body, {
    headers: { 'Content-Disposition': `attachment; filename="${name}"` },
  });
}

function csv(columns: string[], rows: unknown[][], name: string) {
  const cell = (value: unknown) => `"${String(value ?? '').replaceAll('"', '""')}"`;
  const lines = [columns, ...rows].map((row) => row.map(cell).join(','));
  // The mark at the start makes Excel read Nepali text correctly.
  return attachment(new Blob(['\uFEFF', lines.join('\r\n')], { type: 'text/csv' }), name);
}
const csvOf = (rows: Row[], name: string) => {
  const columns = Object.keys(rows[0] ?? {}).filter((key) => key !== 'id');
  return csv(
    columns,
    rows.map((row) => columns.map((column) => row[column])),
    name,
  );
};

async function printed(state: State, url: string) {
  const name = PRINTED.get(normalise(`${state.session.school?.id}:${url}`));
  if (!name)
    throw new DemoError(
      404,
      'The demo only has the files made when it was recorded, for the current month. The full system makes this one too.',
    );
  const response = await fetch(`${import.meta.env.BASE_URL}demo-files/${name}`);
  if (!response.ok) throw new DemoError(500, 'The file could not be loaded.');
  return attachment(await response.blob(), name.replace(/^\d+-/, ''));
}

/** Everyone's attendance between two dates, added up from the daily sheets. */
function attendanceReport(state: State, who: string, params: URLSearchParams) {
  const people = new Map<number, Row>();
  const [start, end] = [params.get('start') ?? '', params.get('end') ?? ''];
  for (const [key, sheet] of Object.entries(state.sheets)) {
    const [path, query] = key.split('?');
    const asked = new URLSearchParams(query);
    if (path !== `/attendance/${who}/` || asked.get('section') !== params.get('section')) continue;
    const date = asked.get('date') ?? '';
    for (const { id, name, roll_no, status } of sheet.rows) {
      const row = people.get(id) ?? {
        id, name, roll_no, present: 0, late: 0, absent: 0, leave: 0, marked: 0, percent: null,
      }; // prettier-ignore
      people.set(id, row);
      if (!status || date < start || date > end) continue;
      row[status]++;
      row.marked++;
      row.percent = Math.round((1000 * (row.present + row.late)) / row.marked) / 10;
    }
  }
  return [...people.values()].sort(
    (a, b) => (a.roll_no ?? 0) - (b.roll_no ?? 0) || a.name.localeCompare(b.name),
  );
}

function sheetFor(state: State, path: string, params: URLSearchParams): Sheet {
  const key = normalise(`${path}?${params}`);
  const known = state.sheets[key];
  if (known) return known;
  // The same people as on any other day, not marked yet.
  const twin = Object.entries(state.sheets).find(
    ([other, sheet]) =>
      other.startsWith(path) &&
      new URLSearchParams(other.split('?')[1]).get('section') === params.get('section') &&
      sheet.rows.length,
  )?.[1];
  const closed = whyClosed(state, params.get('date') ?? '');
  return {
    closed,
    rows: (twin?.rows ?? []).map((row) => ({ ...row, status: null, note: '' })),
  };
}

function saveSheet(state: State, path: string, body: Row): Sheet {
  const params = new URLSearchParams({ date: body.date });
  if (body.section) params.set('section', String(body.section));
  if (body.date > today(state))
    throw new DemoError(400, "Attendance can't be marked for a future date.");
  const sheet = sheetFor(state, path, params);
  const marks = new Map<number, Row>(body.rows.map((row: Row) => [row.id, row]));
  const saved = {
    closed: sheet.closed,
    rows: sheet.rows.map((row) => ({ ...row, ...marks.get(row.id) })),
  };
  const key = normalise(`${path}?${params}`);
  state.sheets[key] = saved;
  publishSheet(state, key, saved);
  return saved;
}

function saveMarks(state: State, body: Row) {
  const key = normalise(`/marks/?exam_subject=${body.exam_subject}&section=${body.section}`);
  const sheet = state.exact[key] as Row | undefined;
  if (!sheet) return notInDemo();
  const marks = new Map<number, Row>(body.rows.map((row: Row) => [row.enrolment, row]));
  sheet.rows = sheet.rows.map((row: Row) => ({ ...row, ...marks.get(row.enrolment) }));
  return sheet;
}

/** The recorded dashboard, moved by whatever the visitor has done since. */
function dashboard(state: State, recorded: Row) {
  const current = figures(state);
  return {
    ...recorded,
    cards: recorded.cards.map((card: Row) => {
      const change = (current[card.key] ?? 0) - (state.start[card.key] ?? 0);
      if (!change) return card;
      const value = Number(card.value) + change;
      return { ...card, value: card.kind === 'money' ? money(value) : value };
    }),
  };
}

/** The recorded month, plus money the visitor recorded in it. */
function summary(state: State, recorded: Row, params: URLSearchParams) {
  const [start, end] = [params.get('start') ?? '', params.get('end') ?? ''];
  const result = structuredClone(recorded);
  const count = (kind: string, name: string, amount: number, date: string | null) => {
    if (!date || date < start || date > end) return;
    const line = result[kind].find((item: Row) => item.name === name);
    if (line) line.amount = money(Number(line.amount) + amount);
    else result[kind].push({ name, amount: money(amount) });
    result[`total_${kind}`] = money(Number(result[`total_${kind}`]) + amount);
  };
  const mine = (path: string) =>
    (state.lists[path] ?? []).filter((row) => state.touched.has(`${path} ${row.id}`));
  for (const row of mine('/account-entries/'))
    count(row.kind, row.category_name, Number(row.amount), row.date);
  for (const row of mine('/payments/'))
    count('income', 'Fees', Number(row.amount) * (row.kind === 'reversal' ? -1 : 1), row.date);
  for (const row of mine('/payslips/')) count('expense', 'Salaries', Number(row.net), row.paid_on);
  result.balance = money(Number(result.total_income) - Number(result.total_expense));
  return result;
}

function report(state: State, path: string, params: URLSearchParams) {
  const output = params.get('output');
  params.delete('output');
  const query = params.size ? `?${params}` : '';
  if (output === 'pdf')
    return printed(state, `${path}?${new URLSearchParams([...params, ['output', 'pdf']])}`);
  const data = state.exact[normalise(path + query)] as Row | undefined;
  if (!data) return notInDemo();
  return output === 'csv' ? csv(data.columns, data.rows, `${path.split('/')[2]}.csv`) : json(data);
}

function freeTeachers(state: State, params: URLSearchParams) {
  const lesson = find(state, '/lessons/', params.get('lesson'));
  const busy = list(state, '/lessons/')
    .filter((row) => row.weekday === lesson?.weekday && row.period === lesson?.period)
    .map((row) => row.teacher);
  const covering = list(state, '/substitutions/')
    .filter((row) => row.date === params.get('date'))
    .filter((row) => find(state, '/lessons/', row.lesson)?.period === lesson?.period)
    .map((row) => row.teacher);
  return list(state, '/users/')
    .filter((row) => row.is_active && row.roles.includes('teacher'))
    .filter((row) => !busy.includes(row.id) && !covering.includes(row.id))
    .map(({ id, full_name }) => ({ id, full_name }));
}

/** Things that aren't one of the plain lists. Returns undefined when the path is one. */
function special(state: State, method: string, path: string, params: URLSearchParams, body: Row) {
  const url = path + (params.size ? `?${params}` : '');
  const { session } = state;
  if (method === 'GET') {
    if (path === '/auth/session/') return json(session);
    if (path === '/dashboard/') {
      const data = state.exact[normalise(url)] as Row | undefined;
      return data ? json(dashboard(state, data)) : undefined;
    }
    if (path === '/notifications/unread/')
      return json({ unread: list(state, '/notifications/').filter((row) => !row.read_at).length });
    if (path === '/calendar/')
      return json(calendar(state, params.get('start') ?? '', params.get('end') ?? ''));
    if (path === '/accounts/summary/') {
      const data = state.exact[normalise(url)] as Row | undefined;
      return data ? json(summary(state, data, params)) : notInDemo();
    }
    if (path === '/accounts/day-book/') {
      const inside = (row: Row) =>
        row.date >= params.get('start')! && row.date <= params.get('end')!;
      return csvOf(list(state, '/account-entries/').filter(inside), 'day-book.csv');
    }
    if (path === '/substitutions/free-teachers/') return json(freeTeachers(state, params));
    if (/^\/reports\/.+/.test(path)) return report(state, path, params);
    const attendance = /^\/attendance\/(students|staff)\/(report\/(export\/)?)?$/.exec(path);
    if (attendance) {
      const [, who = '', isReport, isFile] = attendance;
      if (!isReport) return json(sheetFor(state, path, params));
      const rows = attendanceReport(state, who, params);
      return isFile ? csvOf(rows, `${who}-attendance.csv`) : json(rows);
    }
    if (path === '/students/export/' || path === '/fee-balances/export/') {
      params.set('page_size', '10000');
      const name = path.replace('export/', '');
      return csvOf(page(state, name, params).results, `${name.replaceAll('/', '')}.csv`);
    }
    if (/\/(pdf|receipt|report-card|admit-cards|ledger|id-cards)\/$/.test(path))
      return printed(state, url);
  }
  if (method === 'POST') {
    if (/^\/attendance\/(students|staff)\/$/.test(path)) return json(saveSheet(state, path, body));
    if (path === '/marks/') return json(saveMarks(state, body));
    if (path === '/notifications/read-all/') {
      for (const row of list(state, '/notifications/')) row.read_at ??= today(state);
      return empty();
    }
  }
  if (method === 'PATCH') {
    if (path === '/auth/profile/') {
      if (body.photo instanceof File) body.photo = URL.createObjectURL(body.photo);
      return json(Object.assign(session.user, body));
    }
    if (path === '/school/settings/') {
      if (body.logo instanceof File) body.logo = URL.createObjectURL(body.logo);
      const saved = Object.assign(state.exact[path] as Row, body);
      for (const key of Object.keys(session.school!)) {
        if (key in body) Object.assign(session.school!, { [key]: body[key] });
      }
      return json(saved);
    }
    const module = /^\/school\/modules\/(.+)\/$/.exec(path)?.[1];
    if (module) {
      const modules = state.exact['/school/modules/'] as Row[];
      for (const row of modules) if (row.code === module) row.is_enabled = body.is_enabled;
      session.disabled_modules = modules.filter((m) => !m.is_enabled).map((m) => m.code);
      return json(modules);
    }
  }
  const exact = state.exact[normalise(url)];
  return method === 'GET' && exact ? json(exact) : undefined;
}

/** Listing, adding, changing, deleting, and actions such as /invoices/5/cancel/. */
function resource(state: State, method: string, path: string, params: URLSearchParams, body: Row) {
  const parts = /^(\/.+?\/)(?:(\d+)\/(?:([a-z-]+)\/)?)?$/.exec(path);
  const [, collection = path, id, action] = parts ?? [];
  if (!state.lists[collection]) {
    // A list this account may not see. Anything else is a step the demo leaves out.
    if (method === 'GET') throw new DemoError(403, 'You do not have permission to see this.');
    return notInDemo();
  }
  if (!id) {
    if (method === 'GET') return json(page(state, collection, params));
    return json(create(state, collection, body), 201);
  }
  const row = find(state, collection, id);
  if (!row) throw new DemoError(404, 'Not found.');
  if (action) {
    const run = ACTIONS[`${collection} ${action}`];
    if (!run) return notInDemo();
    touch(state, collection, Number(id));
    return json(run(state, row, body) ?? row);
  }
  if (method === 'DELETE') {
    remove(state, collection, Number(id));
    return empty();
  }
  if (method === 'PATCH') return json(update(state, collection, Number(id), body));
  return json(state.details[path] ?? row);
}

function signIn({ email }: Row) {
  // Any password works: there is nothing here to protect.
  const account = accounts.find((item) => item.email === String(email).trim().toLowerCase());
  if (!account)
    throw new DemoError(400, 'This account is not in the demo. Choose one of the roles below.');
  sessionStorage.setItem(SIGNED_IN, account.file);
  return json({ access: account.file });
}

async function answer(method: string, url: URL, school: string | null, body: Row) {
  const path = url.pathname.replace('/api/v1', '');
  const account = sessionStorage.getItem(SIGNED_IN);
  if (path === '/auth/login/') return signIn(body);
  if (path === '/auth/logout/') {
    sessionStorage.removeItem(SIGNED_IN);
    return empty();
  }
  if (path === '/auth/password-reset/' || path === '/auth/set-password/') return empty();
  if (!account) return fail(401, 'Please sign in.');
  if (path === '/auth/refresh/' || path === '/auth/change-password/')
    return json({ access: account });
  const state = await open(school ? `${account}-${school}` : account);
  catchUp(state);
  const before = new Set(state.touched);
  const response =
    special(state, method, path, url.searchParams, body) ??
    resource(state, method, path, url.searchParams, body);
  publish(state, before);
  return response;
}

/** A stand-in for fetch(). */
export async function demoFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  const body: Row =
    init.body instanceof FormData
      ? Object.fromEntries(init.body)
      : typeof init.body === 'string'
        ? JSON.parse(init.body)
        : {};
  try {
    const url = new URL(input, window.location.origin);
    return await answer(init.method ?? 'GET', url, headers.get('X-School-ID'), body);
  } catch (error) {
    if (error instanceof DemoError) return fail(error.status, error.message, error.fields);
    throw error;
  }
}
