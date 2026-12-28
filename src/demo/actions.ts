import { now } from './clock';
import {
  DemoError,
  find,
  list,
  money,
  refuse,
  sum,
  today,
  touch,
  type Row,
  type State,
} from './store';

export const notInDemo = (): never => {
  throw new DemoError(400, "This step isn't part of the demo. It works in the full system.");
};

/** Where a field that holds an id points to, and what the row then shows about it. */
const LINKS: Record<string, { path: string; show: (target: Row) => Row }> = {
  academic_year: { path: '/academic-years/', show: (r) => ({ academic_year_name: r.name }) },
  term: { path: '/terms/', show: (r) => ({ term_name: r.name }) },
  school_class: { path: '/classes/', show: (r) => ({ class_name: r.name }) },
  section: { path: '/sections/', show: (r) => ({ section_name: `${r.class_name} ${r.name}` }) },
  subject: { path: '/subjects/', show: (r) => ({ subject_name: r.name }) },
  class_subject: {
    path: '/class-subjects/',
    show: ({ school_class, class_name, subject, subject_name }) => ({
      school_class,
      class_name,
      subject,
      subject_name,
    }),
  },
  teacher: { path: '/users/', show: (r) => ({ teacher_name: r.full_name }) },
  student: { path: '/students/', show: (r) => ({ student_name: r.full_name }) },
  staff: { path: '/staff/', show: (r) => ({ staff_name: r.full_name }) },
  department: { path: '/departments/', show: (r) => ({ department_name: r.name }) },
  designation: { path: '/designations/', show: (r) => ({ designation_name: r.name }) },
  fee_type: { path: '/fee-types/', show: (r) => ({ fee_type_name: r.name }) },
  category: {
    path: '/account-categories/',
    show: (r) => ({ category_name: r.name, kind: r.kind }),
  },
  leave_type: { path: '/leave-types/', show: (r) => ({ leave_type_name: r.name }) },
  exam: { path: '/exams/', show: (r) => ({ exam_name: r.name }) },
  book: { path: '/books/', show: (r) => ({ book_title: r.title }) },
  room: { path: '/hostel-rooms/', show: (r) => ({ room_name: `${r.building} ${r.number}` }) },
  vehicle: { path: '/vehicles/', show: (r) => ({ vehicle_number: r.number }) },
  stop: {
    path: '/bus-stops/',
    show: (r) => {
      return { stop_detail: r };
    },
  },
  item: { path: '/inventory-items/', show: (r) => ({ item_name: r.name, unit: r.unit }) },
  period: { path: '/periods/', show: (r) => ({ period_name: r.name }) },
};
/** Fields named like a link that are plain text in these lists. */
const PLAIN: Record<string, string[]> = {
  '/books/': ['category'],
  '/inventory-items/': ['category'],
  '/lessons/': ['room'],
};

/** Form values as the backend would return them: numbers, two decimals, null for blank. */
function typed(path: string, sample: Row | undefined, body: Row): Row {
  return Object.fromEntries(
    Object.entries(body).map(([key, value]) => {
      const like = sample?.[key];
      if (key in LINKS && !PLAIN[path]?.includes(key)) return [key, value ? Number(value) : null];
      if (value instanceof File) return [key, value.size ? URL.createObjectURL(value) : null];
      if (typeof like === 'number') return [key, value === '' ? null : Number(value)];
      if (value !== '' && typeof like === 'string' && /^-?\d+\.\d\d$/.test(like))
        return [key, money(Number(value))];
      return [key, value];
    }),
  );
}

function linked(state: State, path: string, row: Row): Row {
  const shown: Row = {};
  for (const [key, link] of Object.entries(LINKS)) {
    if (!(key in row) || PLAIN[path]?.includes(key)) continue;
    const target = find(state, link.path, row[key]);
    if (target) Object.assign(shown, link.show(target));
    // Not every account may list the target. A row pointing to it has the same words.
    else if (row[key] !== null) {
      const twin = list(state, path).find((r) => r[key] === row[key] && r.id !== row.id);
      if (twin && `${key}_name` in twin) shown[`${key}_name`] = twin[`${key}_name`];
    } else shown[`${key}_name`] = null;
  }
  return shown;
}

/** Above every recorded id, and never the same for two accounts. */
let lastId = 1000;
const nextId = () => ++lastId;
const nextNo = (rows: Row[], key: string, prefix: string, digits: number) => {
  const last = Math.max(0, ...rows.map((row) => Number(String(row[key]).replace(/\D/g, ''))));
  return prefix + String(last + 1).padStart(digits, '0');
};

/** Puts a new row first, where the visitor will see it. */
function add(state: State, path: string, row: Row): Row {
  const rows = list(state, path);
  const saved = { id: nextId(), ...row };
  rows.unshift(saved);
  touch(state, path, saved.id);
  return saved;
}

const blankOf = (value: unknown) =>
  Array.isArray(value)
    ? []
    : typeof value === 'number'
      ? 0
      : typeof value === 'boolean'
        ? false
        : null;

export function create(state: State, path: string, body: Row): Row {
  const special = CREATE[path];
  if (special) return special(state, body);
  return add(state, path, build(state, path, body));
}

function build(state: State, path: string, body: Row): Row {
  const sample = list(state, path)[0];
  const row: Row = {
    ...Object.fromEntries(
      Object.entries(sample ?? {})
        .filter(([key]) => key !== 'id')
        .map(([key, value]) => [key, typeof value === 'string' ? '' : blankOf(value)]),
    ),
    ...typed(path, sample, body),
    is_active: true,
    created_at: now().toISOString(),
    author: state.session.user.full_name,
    recorded_by: state.session.user.full_name,
  };
  return { ...row, ...linked(state, path, row) };
}

export function update(state: State, path: string, id: number, body: Row): Row {
  const row = find(state, path, id);
  const detail = state.details[`${path}${id}/`];
  if (!row) throw new DemoError(404, 'Not found.');
  const changes = typed(path, { ...row, ...detail }, body);
  Object.assign(changes, linked(state, path, { id, ...changes }));
  if (detail) {
    Object.assign(detail, changes);
    for (const key of Object.keys(row)) if (key in changes) row[key] = changes[key];
  } else Object.assign(row, changes);
  if (path === '/academic-years/' && body.is_current) setCurrent(state, id);
  touch(state, path, id);
  return detail ?? row;
}

export function remove(state: State, path: string, id: number) {
  state.lists[path] = list(state, path).filter((row) => row.id !== id);
  touch(state, path, id);
}

const setCurrent = (state: State, id: number) => {
  for (const row of list(state, '/academic-years/')) row.is_current = row.id === id;
};

/** Fees: a student's balance is always the sum of their invoices. */
function rebalance(state: State, student: number) {
  const day = today(state);
  const open = list(state, '/invoices/').filter(
    (row) => row.student === student && row.status === 'issued',
  );
  for (const row of list(state, '/invoices/'))
    if (row.student === student) touch(state, '/invoices/', row.id);
  const balance = find(state, '/fee-balances/', student);
  if (!balance) return;
  touch(state, '/fee-balances/', student);
  balance.billed = money(sum(open, 'total'));
  balance.paid = money(sum(open, 'paid'));
  balance.balance = money(sum(open, 'balance'));
  balance.overdue = money(
    sum(
      open.filter((row) => row.due_date < day),
      'balance',
    ),
  );
}

function pay(invoice: Row, amount: number) {
  invoice.paid = money(Number(invoice.paid) + amount);
  invoice.balance = money(Number(invoice.total) - Number(invoice.paid));
}

/** The oldest bills are paid first. */
function recordPayment(state: State, body: Row): Row {
  const student = Number(body.student);
  const amount = Number(body.amount);
  if (body.date > today(state)) refuse('date', "The payment date can't be in the future.");
  const owing = list(state, '/invoices/')
    .filter((r) => r.student === student && r.status === 'issued' && Number(r.balance) > 0)
    .sort((a, b) => a.due_date.localeCompare(b.due_date) || a.id - b.id);
  const owed = sum(owing, 'balance');
  if (amount > owed) refuse('amount', `This is more than the balance of ${money(owed)}.`);
  let left = amount;
  const allocations: Row[] = [];
  for (const invoice of owing) {
    if (left <= 0) break;
    const part = Math.min(left, Number(invoice.balance));
    pay(invoice, part);
    allocations.push({
      id: allocations.length + 1,
      invoice_no: invoice.invoice_no,
      title: invoice.title,
      amount: money(part),
    });
    left -= part;
  }
  rebalance(state, student);
  const payments = list(state, '/payments/');
  return add(state, '/payments/', {
    ...body,
    student,
    student_name: find(state, '/fee-balances/', student)?.full_name,
    admission_no: find(state, '/fee-balances/', student)?.admission_no,
    receipt_no: nextNo(payments, 'receipt_no', 'R', 6),
    kind: 'payment',
    amount: money(amount),
    allocations,
    reverses_no: null,
    reversed_by_no: null,
  });
}

/** One invoice per student of a class, from the class's fees, extra fees and scholarships. */
function bill(state: State, body: Row) {
  const className = find(state, '/classes/', body.school_class)?.name;
  const due = (row: Row) => body.frequencies.includes(row.frequency);
  const fees = list(state, '/fee-structures/').filter(
    (row) => row.school_class === Number(body.school_class) && due(row),
  );
  let created = 0;
  let skipped = 0;
  const students = list(state, '/fee-balances/').filter(
    (row) => row.class_name === className && row.status === 'active',
  );
  for (const student of students) {
    const mine = list(state, '/invoices/').filter((row) => row.student === student.id);
    const extra = list(state, '/student-fees/').filter(
      (row) => row.student === student.id && due(row),
    );
    const items = [...fees, ...extra].map((row, index) => ({
      id: index + 1,
      fee_type_name: row.fee_type_name,
      amount: row.amount,
    }));
    if (!items.length || mine.some((r) => r.title === body.title && r.status === 'issued')) {
      skipped++;
      continue;
    }
    const off = list(state, '/scholarships/')
      .filter((row) => row.student === student.id)
      .reduce((total, row) => {
        const covered = items.filter((i) => !row.fee_type || i.fee_type_name === row.fee_type_name);
        return total + (sum(covered, 'amount') * Number(row.percent)) / 100;
      }, 0);
    const total = money(sum(items, 'amount') - off);
    add(state, '/invoices/', {
      invoice_no: nextNo(list(state, '/invoices/'), 'invoice_no', 'INV', 6),
      student: student.id,
      student_name: student.full_name,
      admission_no: student.admission_no,
      class_name: `${student.class_name} ${student.section_name ?? ''}`.trim(),
      title: body.title,
      issue_date: body.issue_date,
      due_date: body.due_date,
      status: 'issued',
      items,
      discounts: off ? [{ id: 1, reason: 'Scholarship', amount: money(off) }] : [],
      total,
      paid: '0.00',
      balance: total,
    });
    rebalance(state, student.id);
    created++;
  }
  return { created, skipped };
}

function admit(state: State, body: Row): Row {
  const { guardian, section, roll_no, ...person } = body;
  const students = list(state, '/students/');
  const place = find(state, '/sections/', section)!;
  const year = list(state, '/academic-years/').find((row) => row.is_current)!;
  const id = nextId();
  const row = {
    id,
    admission_no: person.admission_no || nextNo(students, 'admission_no', '', 5),
    full_name: person.full_name,
    gender: person.gender,
    status: 'active',
    class_name: place.class_name,
    section_name: place.name,
    roll_no: roll_no ? Number(roll_no) : null,
  };
  const enrolment = add(state, '/enrolments/', {
    student: id,
    student_name: row.full_name,
    admission_no: row.admission_no,
    academic_year: year.id,
    academic_year_name: year.name,
    section: place.id,
    section_name: place.name,
    class_name: place.class_name,
    roll_no: row.roll_no,
    status: 'active',
  });
  const sample = Object.values(state.details)[0] ?? {};
  const detail = {
    ...Object.fromEntries(
      Object.entries(sample).map(([key, value]) => [
        key,
        typeof value === 'string' ? '' : blankOf(value),
      ]),
    ),
    ...person,
    ...row,
    photo: null,
    login_email: null,
    enrolments: [enrolment],
    guardians: guardian ? [guardianLink(state, guardian, true)] : [],
  };
  state.details[`/students/${id}/`] = detail;
  add(state, '/students/', row);
  list(state, '/fee-balances/').unshift({
    ...row,
    billed: '0.00',
    paid: '0.00',
    balance: '0.00',
    overdue: '0.00',
  });
  state.exact[`/attendance/students/${id}/`] = {
    present: 0, late: 0, absent: 0, leave: 0, marked: 0, percent: null, exceptions: [],
  }; // prettier-ignore
  return detail;
}

function guardianLink(state: State, { relation, is_primary, ...person }: Row, primary = false) {
  const guardian = add(state, '/guardians/', {
    email: '',
    occupation: '',
    address: '',
    ...person,
    login_email: null,
  });
  return { id: guardian.id, relation, is_primary: primary || !!is_primary, guardian };
}

const days = (from: string, to: string) => (Date.parse(to) - Date.parse(from)) / 86_400_000 + 1;

/** What a staff member earns in one month, as a payslip. */
function payslip(run: Row, person: Row): Row {
  const lines: Row[] = person.current_items.map((line: Row, index: number) => ({
    id: index + 1,
    name: line.name,
    kind: line.kind,
    amount: line.amount,
  }));
  return retotal({
    run: run.id,
    run_title: run.title,
    run_status: run.status,
    staff: person.id,
    staff_name: person.full_name,
    staff_no: person.staff_no,
    basic: person.current_basic,
    items: lines,
    paid_on: null,
    method: '',
    reference: '',
  });
}
function retotal(slip: Row): Row {
  const of = (kind: string) =>
    sum(
      slip.items.filter((line: Row) => line.kind === kind),
      'amount',
    );
  slip.allowances = money(of('allowance'));
  slip.deductions = money(of('deduction'));
  slip.net = money(Number(slip.basic) + of('allowance') - of('deduction'));
  return slip;
}
function refreshRun(state: State, id: number) {
  const run = find(state, '/payroll-runs/', id)!;
  const slips = list(state, '/payslips/').filter((row) => row.run === id);
  for (const slip of slips) slip.run_status = run.status;
  run.payslip_count = slips.length;
  run.paid_count = slips.filter((row) => row.paid_on).length;
  run.total = money(sum(slips, 'net'));
  for (const person of list(state, '/staff-pay/')) {
    const due = list(state, '/payslips/').filter(
      (row) => row.staff === person.id && row.run_status === 'finalised',
    );
    person.paid = money(sum(due.filter((row) => row.paid_on), 'net')); // prettier-ignore
    person.unpaid = money(sum(due.filter((row) => !row.paid_on), 'net')); // prettier-ignore
  }
  touch(state, '/payroll-runs/', id);
  return run;
}
function addSlips(state: State, run: Row) {
  const have = list(state, '/payslips/').filter((row) => row.run === run.id);
  for (const person of list(state, '/staff-pay/'))
    if (
      person.status === 'active' &&
      person.current_basic &&
      !have.some((row) => row.staff === person.id)
    )
      add(state, '/payslips/', payslip(run, person));
  return refreshRun(state, run.id);
}

const CREATE: Record<string, (state: State, body: Row) => Row> = {
  '/students/': admit,
  '/payments/': recordPayment,
  '/invoices/': bill,
  '/tasks/': (state, body) =>
    add(state, '/tasks/', { notes: '', date: null, time: null, ...body, done: false }),
  '/exams/': (state, body) =>
    add(state, '/exams/', { ...build(state, '/exams/', body), publications: [] }),
  '/users/': (state, body) =>
    add(state, '/users/', {
      ...build(state, '/users/', body),
      last_login: null,
      has_set_password: false,
    }),
  '/staff/': (state, body) =>
    add(state, '/staff/', {
      ...build(state, '/staff/', body),
      staff_no: body.staff_no || nextNo(list(state, '/staff/'), 'staff_no', 'S', 4),
      status: 'active',
      leave_date: null,
      photo: null,
      login_email: null,
    }),
  '/account-entries/': (state, body) =>
    add(state, '/account-entries/', {
      ...build(state, '/account-entries/', body),
      voucher_no: nextNo(list(state, '/account-entries/'), 'voucher_no', 'V', 6),
      reverses_no: null,
      reversed_by_no: null,
    }),
  '/leave-requests/': (state, body) => {
    const row = build(state, '/leave-requests/', body);
    return add(state, '/leave-requests/', {
      ...row,
      staff_name: row.staff_name || state.session.user.full_name,
      days: days(body.start_date, body.end_date),
      status: 'pending',
      decided_by_name: null,
      decision_note: '',
    });
  },
  '/book-loans/': (state, body) => {
    const book = find(state, '/books/', body.book)!;
    if (book.available < 1) refuse('book', 'No copy of this book is free.');
    book.available--;
    const row = build(state, '/book-loans/', body);
    return add(state, '/book-loans/', {
      ...row,
      borrower:
        find(state, '/students/', row.student)?.full_name ??
        find(state, '/staff/', row.staff)?.full_name,
      issued_on: today(state),
      returned_on: null,
      is_overdue: false,
    });
  },
  '/books/': (state, body) =>
    add(state, '/books/', {
      ...build(state, '/books/', body),
      available: Number(body.copies),
    }),
  '/stock-movements/': (state, body) => {
    const item = find(state, '/inventory-items/', body.item)!;
    const quantity = Number(body.quantity);
    // An "adjust" may carry its own sign.
    const change = body.kind === 'out' ? -quantity : quantity;
    if (item.stock + change < 0) refuse('quantity', `Only ${item.stock} in stock.`);
    item.stock += change;
    return add(state, '/stock-movements/', build(state, '/stock-movements/', body));
  },
  '/hostel-stays/': (state, body) => {
    const room = find(state, '/hostel-rooms/', body.room)!;
    if (room.occupied >= room.beds) refuse('room', 'This room is full.');
    room.occupied++;
    return add(state, '/hostel-stays/', {
      ...build(state, '/hostel-stays/', body),
      start_date: body.start_date ?? today(state),
      end_date: null,
    });
  },
  '/riders/': (state, body) => {
    const stop = find(state, '/bus-stops/', body.stop)!;
    const bus = find(state, '/vehicles/', stop.vehicle)!;
    if (bus.riders >= bus.seats) refuse('stop', 'This bus is full.');
    bus.riders++;
    return add(state, '/riders/', {
      ...build(state, '/riders/', body),
      driver_name: bus.driver_name,
      driver_phone: bus.driver_phone,
      start_date: body.start_date ?? today(state),
      end_date: null,
    });
  },
  '/payroll-runs/': (state, body) =>
    addSlips(
      state,
      add(state, '/payroll-runs/', {
        ...body,
        status: 'draft',
        payslip_count: 0,
        paid_count: 0,
        total: '0.00',
      }),
    ),
  '/salaries/': (state, body) => {
    const person = find(state, '/staff-pay/', body.staff)!;
    const items = body.items.map((line: Row, index: number) => {
      const part = find(state, '/salary-components/', line.component)!;
      const amount = line.amount ?? (Number(body.basic) * Number(part.percent)) / 100;
      return {
        id: index + 1,
        component: part.id,
        name: part.name,
        kind: part.kind,
        amount: money(Number(amount)),
      };
    });
    person.current_basic = money(Number(body.basic));
    person.current_items = items;
    return add(state, '/salaries/', {
      staff: person.id,
      staff_name: person.full_name,
      effective_from: body.effective_from,
      basic: person.current_basic,
      items,
    });
  },
  // Their wording and numbering come from the backend, and so does the printed page.
  '/certificates/': notInDemo,
};

type Action = (state: State, row: Row, body: Row) => unknown;
const set =
  (changes: Row): Action =>
  (_, row) =>
    Object.assign(row, changes);
const endOn: Action = (state, row) => {
  row.end_date = today(state);
  const room = find(state, '/hostel-rooms/', row.room);
  if (room) room.occupied--;
  const bus = find(state, '/vehicles/', row.stop_detail?.vehicle);
  if (bus) bus.riders--;
};
const decide =
  (status: string): Action =>
  (state, row, body) =>
    Object.assign(row, {
      status,
      decided_by_name: state.session.user.full_name,
      decision_note: body.note ?? '',
    });
const setLogin: Action = (_, row, body) => {
  row.login_email = body.email;
};
const reversal = (state: State, path: string, row: Row, key: string, prefix: string) => {
  const copy = add(state, path, {
    ...row,
    id: nextId(),
    [key]: nextNo(list(state, path), key, prefix, 6),
    date: today(state),
    reverses_no: row[key],
    reversed_by_no: null,
  });
  row.reversed_by_no = copy[key];
  return copy;
};

/** What happens at /list/5/action/. */
export const ACTIONS: Record<string, Action> = {
  '/academic-years/ set-current': (state, row) => setCurrent(state, row.id),
  '/platform/schools/ suspend': set({ is_active: false }),
  '/platform/schools/ activate': set({ is_active: true }),
  '/users/ activate': set({ is_active: true }),
  '/users/ deactivate': set({ is_active: false }),
  '/users/ send-password-link': set({}),
  '/leave-requests/ approve': decide('approved'),
  '/leave-requests/ reject': decide('rejected'),
  '/leave-requests/ cancel': set({ status: 'cancelled' }),
  '/hostel-stays/ end': endOn,
  '/riders/ end': endOn,
  '/book-loans/ return': (state, row) => {
    Object.assign(row, { returned_on: today(state), is_overdue: false });
    const book = find(state, '/books/', row.book);
    if (book) book.available++;
  },
  '/invoices/ discount': (state, row, body) => {
    const amount = Number(body.amount);
    if (amount > Number(row.balance)) refuse('amount', `The balance is only ${row.balance}.`);
    row.discounts.push({
      id: row.discounts.length + 1,
      reason: body.reason,
      amount: money(amount),
    });
    row.total = money(Number(row.total) - amount);
    pay(row, 0);
    rebalance(state, row.student);
  },
  '/invoices/ cancel': (state, row) => {
    row.status = 'cancelled';
    rebalance(state, row.student);
  },
  '/payments/ reverse': (state, row, body) => {
    for (const part of row.allocations) {
      const invoice = list(state, '/invoices/').find((r) => r.invoice_no === part.invoice_no);
      if (invoice) pay(invoice, -Number(part.amount));
    }
    rebalance(state, row.student);
    const copy = reversal(state, '/payments/', row, 'receipt_no', 'R');
    return Object.assign(copy, { kind: 'reversal', note: body.reason });
  },
  '/account-entries/ reverse': (state, row, body) => {
    const copy = reversal(state, '/account-entries/', row, 'voucher_no', 'V');
    return Object.assign(copy, {
      amount: money(-Number(row.amount)),
      description: body.reason ?? '',
    });
  },
  '/payroll-runs/ add-missing': (state, row) => addSlips(state, row),
  '/payroll-runs/ finalise': (state, row) => {
    row.status = 'finalised';
    return refreshRun(state, row.id);
  },
  '/payslips/ pay': (state, row, body) => {
    Object.assign(row, body);
    refreshRun(state, row.run);
  },
  '/payslips/ adjust': (state, row, body) => {
    row.items.push({ ...body, id: nextId(), amount: money(Number(body.amount)) });
    retotal(row);
    refreshRun(state, row.run);
  },
  '/payslips/ remove-item': (state, row, body) => {
    row.items = row.items.filter((line: Row) => line.id !== Number(body.item));
    retotal(row);
    refreshRun(state, row.run);
  },
  '/staff/ create-login': setLogin,
  '/staff/ mark-left': (_, row, body) =>
    Object.assign(row, { status: 'left', leave_date: body.leave_date }),
  '/guardians/ create-login': (state, row, body) => {
    row.login_email = body.email;
    for (const student of Object.values(state.details))
      for (const link of student.guardians ?? [])
        if (link.guardian.id === row.id) link.guardian.login_email = body.email;
  },
  '/students/ create-login': (state, row, body) => {
    state.details[`/students/${row.id}/`]!.login_email = body.email;
  },
  '/students/ add-guardian': (state, row, body) => {
    const student = state.details[`/students/${row.id}/`]!;
    if (body.is_primary) for (const link of student.guardians) link.is_primary = false;
    student.guardians.push(guardianLink(state, body));
  },
  '/students/ change-section': (state, row, body) => {
    const section = find(state, '/sections/', body.section)!;
    const place = {
      class_name: section.class_name,
      section_name: section.name,
      roll_no: body.roll_no ? Number(body.roll_no) : null,
    };
    const student = state.details[`/students/${row.id}/`]!;
    const current = student.enrolments.find((e: Row) => e.status === 'active');
    for (const target of [row, student, find(state, '/fee-balances/', row.id) ?? {}])
      Object.assign(target, place);
    if (current) Object.assign(current, place, { section: section.id });
  },
  '/students/ transfer': (state, row) => {
    const student = state.details[`/students/${row.id}/`]!;
    for (const target of [row, student, find(state, '/fee-balances/', row.id) ?? {}])
      target.status = 'transferred';
    for (const enrolment of student.enrolments)
      if (enrolment.status === 'active') enrolment.status = 'transferred';
  },
};

/** The visitor's own changes, shown on the calendar in place of what was recorded. */
export function calendar(state: State, start: string, end: string): Row[] {
  const kinds: Record<string, [string, (row: Row) => Row]> = {
    task: ['/tasks/', (r) => ({ start_date: r.date, end_date: r.date, start_time: r.time, done: r.done, detail: r.notes })],
    event: ['/events/', (r) => ({ start_date: r.start_date, end_date: r.end_date, detail: r.description })],
    notice: ['/notices/', (r) => ({ start_date: today(state), end_date: today(state), detail: r.body })],
    homework: ['/homework/', (r) => ({ start_date: r.due_date, end_date: r.due_date, detail: r.section_name })],
    holiday: ['/holidays/', (r) => ({ start_date: r.start_date, end_date: r.end_date, title: r.name })],
  }; // prettier-ignore
  const changed = (kind: string, id: number) => state.touched.has(`${kinds[kind]?.[0]} ${id}`);
  const recorded = state.calendar.filter((item) => !changed(item.kind, item.id));
  const own = Object.entries(kinds).flatMap(([kind, [path, dates]]) =>
    (state.lists[path] ?? [])
      .filter((row) => changed(kind, row.id))
      .map((row) => ({
        kind,
        id: row.id,
        title: row.title,
        start_time: null,
        end_time: null,
        cover: false,
        done: false,
        ...dates(row),
      })),
  );
  return [...recorded, ...own].filter(
    (item: Row) => item.start_date && item.start_date <= end && item.end_date >= start,
  );
}

/** Days off for a date the recording doesn't hold. */
export function whyClosed(state: State, date: string): string | null {
  const holiday = state.lists['/holidays/']?.find(
    (row) => row.start_date <= date && date <= row.end_date,
  );
  if (holiday) return holiday.name;
  const weekday = new Date(`${date}T00:00Z`).getUTCDay() || 7;
  return state.session.school?.weekly_days_off.includes(weekday) ? 'Weekly day off' : null;
}
