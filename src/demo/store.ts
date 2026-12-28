import type { Session } from '@/lib/session';
import { now } from './clock';

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- rows differ per endpoint
export type Row = Record<string, any>;
export interface Sheet {
  closed: string | null;
  rows: Row[];
}

interface Recording {
  session: Session;
  /** Every row of each list this account may see. */
  lists: Record<string, Row[]>;
  /** Full records whose list row is shorter, by path. */
  details: Record<string, Row>;
  /** Answers kept for one exact path and query. */
  exact: Record<string, unknown>;
  calendar: Row[];
  /** Attendance sheets by path and query. */
  sheets: Record<string, Sheet>;
}

export interface State extends Recording {
  /** Rows added, changed or deleted by the visitor, as "/tasks/ 5". */
  touched: Set<string>;
  /** The part of `touched` that the current request added. */
  changed: Set<string>;
  /** Dashboard figures before the visitor changed anything. */
  start: Record<string, number>;
}

export class DemoError extends Error {
  readonly status: number;
  readonly fields: Record<string, string[]> | null;
  constructor(status: number, message: string, fields: Record<string, string[]> | null = null) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}
export const refuse = (field: string, message: string): never => {
  throw new DemoError(400, 'Please correct the errors below.', { [field]: [message] });
};

const recordings = import.meta.glob<{ default: Recording }>([
  './data/*.json',
  '!./data/meta.json',
  '!./data/files.json',
]);
const states = new Map<string, State>();

/** One order of parameters, so a query matches however it was written. */
export function normalise(url: string) {
  const [path, query] = url.split('?') as [string, string | undefined];
  if (!query) return path;
  const params = new URLSearchParams(query);
  params.sort();
  return `${path}?${params}`;
}
const normaliseKeys = <T>(record: Record<string, T>) =>
  Object.fromEntries(Object.entries(record).map(([key, value]) => [normalise(key), value]));

/** An account's data. Changes stay until the page is reloaded, also after signing out. */
export async function open(file: string): Promise<State> {
  const known = states.get(file);
  if (known) return known;
  const load = recordings[`./data/${file}.json`];
  if (!load) throw new DemoError(400, 'This school has no data in the demo.');
  const recording = structuredClone((await load()).default);
  // Two requests may load the same account at once. Both must end up with the first copy.
  const first = states.get(file);
  if (first) return first;
  const state: State = {
    ...recording,
    exact: normaliseKeys(recording.exact),
    sheets: normaliseKeys(recording.sheets),
    touched: new Set(),
    changed: new Set(),
    start: {},
  };
  state.start = figures(state);
  states.set(file, state);
  return state;
}

export const today = (state: State) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: state.session.school?.timezone }).format(now());
export const list = (state: State, path: string): Row[] => (state.lists[path] ??= []);
export const find = (state: State, path: string, id: unknown) =>
  state.lists[path]?.find((row) => row.id === Number(id));
export function touch(state: State, path: string, id: number) {
  state.touched.add(`${path} ${id}`);
  state.changed.add(`${path} ${id}`);
}
export const money = (value: number) => value.toFixed(2);
export const sum = (rows: Row[], key: string) =>
  rows.reduce((total, row) => total + Number(row[key]), 0);

/** Dashboard numbers that follow what the visitor does. */
export function figures(state: State): Record<string, number> {
  const day = today(state);
  const rows = (path: string) => state.lists[path] ?? [];
  const balances = rows('/fee-balances/');
  const marks = Object.entries(state.sheets)
    .filter(([key]) => key.startsWith('/attendance/students/') && key.includes(`date=${day}`))
    .flatMap(([, sheet]) => sheet.rows.filter((row) => row.status));
  const loans = rows('/book-loans/').filter((row) => !row.returned_on);
  return {
    students: rows('/students/').filter((row) => row.status === 'active').length,
    active_users: rows('/users/').filter((row) => row.is_active).length,
    classes: rows('/classes/').filter((row) => row.is_active).length,
    sections: rows('/sections/').filter((row) => row.is_active).length,
    subjects: rows('/subjects/').filter((row) => row.is_active).length,
    fees_outstanding: sum(balances, 'balance'),
    fees_due: sum(balances, 'balance'),
    fees_overdue: sum(balances, 'overdue'),
    collected_this_month: rows('/payments/').reduce(
      (total, row) => total + Number(row.amount) * (row.kind === 'reversal' ? -1 : 1),
      0,
    ),
    marked_today: marks.length,
    absent_today: marks.filter((row) => row.status === 'absent').length,
    books_out: loans.length,
    books_overdue: loans.filter((row) => row.is_overdue).length,
    tasks_due: rows('/tasks/').filter((row) => !row.done && row.date && row.date <= day).length,
  };
}

type Test = (row: Row, value: string, state: State) => boolean;
const yes = (value: string) => value === 'true';
const inClass: Test = (row, value, state) =>
  row.class_name === find(state, '/classes/', value)?.name;
const inSection: Test = (row, value, state) => {
  const section = find(state, '/sections/', value);
  return row.class_name === section?.class_name && row.section_name === section?.name;
};
const place = { school_class: inClass, section: inSection, academic_year: () => true };

/** Filters that are more than "this column equals this value". */
const FILTERS: Record<string, Record<string, Test>> = {
  '/students/': place,
  '/fee-balances/': {
    ...place,
    owing: (row, value) => Number(row.balance) > 0 === yes(value),
    overdue: (row, value) => Number(row.overdue) > 0 === yes(value),
  },
  '/invoices/': {
    unpaid: (row, value) => (row.status === 'issued' && Number(row.balance) > 0) === yes(value),
  },
  '/payslips/': { paid: (row, value) => !!row.paid_on === yes(value) },
  '/users/': { role: (row, value) => row.roles.includes(value) },
  '/exam-subjects/': {
    class_subject__school_class: (row, value) => row.school_class === Number(value),
  },
  '/account-entries/': { category__kind: (row, value) => row.kind === value },
  '/tasks/': { done_at__isnull: (row, value) => !row.done === yes(value) },
  '/book-loans/': {
    state: (row, value) =>
      value === 'returned'
        ? !!row.returned_on
        : !row.returned_on && (value !== 'overdue' || row.is_overdue),
  },
  '/results/': {
    section: (row, value, state) => {
      const section = find(state, '/sections/', value);
      return row.section_name === `${section?.class_name} ${section?.name}`;
    },
  },
};

function matches(state: State, path: string, row: Row, name: string, value: string) {
  const special = FILTERS[path]?.[name];
  if (special) return special(row, value, state);
  const [column = '', test] = name
    .replace(/^date_from$/, 'date__gte')
    .replace(/^date_to$/, 'date__lte')
    .split('__');
  if (test === 'isnull') return (row[column] === null) === yes(value);
  if (test === 'gte') return row[column] >= value;
  if (test === 'lte') return row[column] <= value;
  return !(column in row) || String(row[column]) === value;
}

/** The value a sort key such as "student__full_name" stands for in the rows we have. */
function sortValue(state: State, row: Row, key: string) {
  if (key.endsWith('school_class__order')) {
    const name = String(row.class_name ?? row.section_name ?? '');
    return state.lists['/classes/']?.find((c) => name === c.name || name.startsWith(`${c.name} `))
      ?.order;
  }
  if (key in row) return row[key];
  const [parent, column] = key.split('__').slice(-2) as [string, string | undefined];
  const flat = column?.replace('full_name', 'name');
  if (`${parent}_${flat}` in row) return row[`${parent}_${flat}`];
  return find(state, `/${parent}s/`, row[parent])?.[column ?? ''] ?? row.id;
}

function compare(a: unknown, b: unknown) {
  if (a === b) return 0;
  if (a === null || a === undefined) return 1;
  if (b === null || b === undefined) return -1;
  const [x, y] = [Number(a), Number(b)];
  return Number.isNaN(x) || Number.isNaN(y) ? String(a).localeCompare(String(b)) : x - y;
}

/** One page of a list, searched, filtered and sorted as the backend would. */
export function page(state: State, path: string, params: URLSearchParams) {
  let rows = state.lists[path] ?? [];
  for (const [name, value] of params) {
    if (['page', 'page_size', 'ordering', 'search'].includes(name)) continue;
    rows = rows.filter((row) => matches(state, path, row, name, value));
  }
  for (const word of (params.get('search') ?? '').toLowerCase().split(/\s+/).filter(Boolean))
    rows = rows.filter((row) =>
      Object.values(row).some(
        (value) => typeof value === 'string' && value.toLowerCase().includes(word),
      ),
    );
  const ordering = params.get('ordering');
  if (ordering) {
    const key = ordering.replace('-', '');
    const sign = ordering.startsWith('-') ? -1 : 1;
    rows = rows.toSorted(
      (a, b) => sign * compare(sortValue(state, a, key), sortValue(state, b, key)),
    );
  }
  const size = Number(params.get('page_size') ?? 25);
  const number = Number(params.get('page') ?? 1);
  return {
    count: rows.length,
    page: number,
    page_size: size,
    total_pages: Math.max(1, Math.ceil(rows.length / size)),
    results: rows.slice((number - 1) * size, number * size),
  };
}
