import { now } from './clock';
import { find, list, touch, type Row, type Sheet, type State } from './store';

/*
 * Each account has its own recording. This carries what one person does to the others who would see
 * it, so a notice posted as the principal is waiting when you switch to the parent.
 */

interface Entry {
  from: State;
  school: number | undefined;
  path: string;
  id: number;
  /** Null when it was deleted. */
  row: Row | null;
  isNew: boolean;
}
type SheetEntry = { from: State; school: number | undefined; key: string; sheet: Sheet };

const log: (Entry | SheetEntry)[] = [];
const read = new WeakMap<State, number>();

const has = (state: State, ...roles: string[]) =>
  state.session.roles.some((role) => roles.includes(role));
const seesAll = (state: State) => has(state, 'school_admin', 'super_admin');
const inSection = (state: State, section: unknown) =>
  list(state, '/lessons/').some((lesson) => lesson.section === section);
const ofStudent = (state: State, row: Row) => !!find(state, '/fee-balances/', row.student);

const VISIBLE: Record<string, (state: State, row: Row) => boolean> = {
  '/events/': () => true,
  '/notices/': (state, row) => {
    if (seesAll(state) || row.audience === 'everyone') return true;
    if (row.audience === 'section') return inSection(state, row.section);
    return has(state, 'student', 'parent')
      ? row.audience === 'families' || (row.audience === 'staff' && has(state, 'teacher'))
      : row.audience === 'staff';
  },
  '/homework/': (state, row) => seesAll(state) || inSection(state, row.section),
  '/leave-requests/': (state, row) =>
    seesAll(state) || row.staff_name === state.session.user.full_name,
  '/invoices/': ofStudent,
  '/payments/': ofStudent,
  '/fee-balances/': (state, row) => !!find(state, '/fee-balances/', row.id),
};

/** What the bell says about a new row. Null when nobody is told. */
const NEWS: Record<string, (state: State, row: Row) => Row | null> = {
  '/notices/': (_, row) => ({ title: row.title, body: row.body, link: '/notices' }),
  '/leave-requests/': (state, row) =>
    seesAll(state)
      ? { title: `Leave request: ${row.staff_name}`, body: row.reason, link: '/leave' }
      : null,
};

const schoolOf = (state: State) => state.session.school?.id;

/** Call after a change, with the keys touched by it. */
export function publish(state: State, before: ReadonlySet<string>) {
  for (const key of state.changed) {
    const [path = '', id] = key.split(' ');
    if (!(path in VISIBLE)) continue;
    const row = find(state, path, id) ?? null;
    log.push({
      from: state,
      school: schoolOf(state),
      path,
      id: Number(id),
      row: structuredClone(row),
      isNew: !before.has(key) && Number(id) > 1000,
    });
  }
  state.changed.clear();
}
export const publishSheet = (from: State, key: string, sheet: Sheet) =>
  log.push({ from, school: schoolOf(from), key, sheet: structuredClone(sheet) });

/** Applies what other people did since this account was last looked at. */
export function catchUp(state: State) {
  for (const entry of log.slice(read.get(state) ?? 0)) {
    if (entry.from === state || entry.school !== schoolOf(state)) continue;
    if ('sheet' in entry) {
      if (entry.key in state.sheets) state.sheets[entry.key] = structuredClone(entry.sheet);
      continue;
    }
    const { path, id, row } = entry;
    if (!(path in state.lists)) continue;
    const rows = list(state, path);
    const at = rows.findIndex((item) => item.id === id);
    if (!row) {
      if (at >= 0) rows.splice(at, 1);
    } else if (VISIBLE[path]!(state, row)) {
      if (at >= 0) Object.assign(rows[at]!, structuredClone(row));
      else rows.unshift(structuredClone(row));
      const news = entry.isNew ? NEWS[path]?.(state, row) : null;
      if (news)
        list(state, '/notifications/').unshift({
          id: id + 1_000_000,
          read_at: null,
          created_at: now().toISOString(),
          ...news,
        });
    } else continue;
    touch(state, path, id);
  }
  // Nothing learned here is news to anyone else.
  state.changed.clear();
  read.set(state, log.length);
}
