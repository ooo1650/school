import NepaliDate from 'nepali-date-converter';

export type DateDisplay = 'AD' | 'BS';

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})/;

/** Dates are stored in AD. Returns the BS date, or null outside the converter's range. */
export function toBS(iso: string): string | null {
  const match = ISO_DATE.exec(iso);
  if (!match) return null;
  try {
    const local = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    return new NepaliDate(local).format('DD MMMM YYYY');
  } catch {
    return null;
  }
}

export function formatDate(iso: string | null | undefined, display: DateDisplay): string {
  if (!iso) return '–';
  const match = ISO_DATE.exec(iso);
  if (!match) return iso;
  if (display === 'BS') {
    const converted = toBS(iso);
    if (converted) return `${converted} BS`;
  }
  const utc = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' }).format(utc);
}

export function formatDateTime(iso: string | null, display: DateDisplay, timeZone: string) {
  if (!iso) return '–';
  const moment = new Date(iso);
  const day = new Intl.DateTimeFormat('en-CA', { timeZone }).format(moment);
  const time = new Intl.DateTimeFormat('en-GB', { timeStyle: 'short', timeZone }).format(moment);
  return `${formatDate(day, display)}, ${time}`;
}

export interface BsDate {
  year: number;
  /** 1 to 12, starting with Baishakh. */
  month: number;
  day: number;
}

export const BS_MONTHS = [
  'Baishakh', 'Jestha', 'Asar', 'Shrawan', 'Bhadra', 'Aswin',
  'Kartik', 'Mangsir', 'Poush', 'Magh', 'Falgun', 'Chaitra',
]; // prettier-ignore

const isoOf = (date: Date) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, '0'))
    .join('-');

export function splitBS(iso: string): BsDate | null {
  const match = ISO_DATE.exec(iso);
  if (!match) return null;
  try {
    const date = new NepaliDate(new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
    return { year: date.getYear(), month: date.getMonth() + 1, day: date.getDate() };
  } catch {
    return null;
  }
}

/** The AD date for a BS date, as the API expects it. Null for a day the month doesn't have. */
export function fromBS({ year, month, day }: BsDate): string | null {
  try {
    const iso = isoOf(new NepaliDate(year, month - 1, day).toJsDate());
    const back = splitBS(iso);
    return back?.month === month && back.day === day ? iso : null;
  } catch {
    return null;
  }
}

export interface Span {
  label: string;
  start: string;
  end: string;
}

export const addDays = (iso: string, days: number) => {
  const [year, month, day] = iso.split('-').map(Number) as [number, number, number];
  return isoOf(new Date(year, month - 1, day + days));
};

/** 0 for Sunday, the first column of a printed Nepali calendar, to 6 for Saturday. */
export const weekdayOf = (iso: string) => new Date(`${iso}T00:00:00Z`).getUTCDay();

/**
 * The month holding this day in the school's calendar, or one before or after it, as AD dates.
 * Null outside the years the BS converter knows.
 */
export function monthOf(iso: string, display: DateDisplay, offset = 0): Span | null {
  const bs = display === 'BS' ? splitBS(iso) : null;
  if (display === 'BS' && !bs) return null;
  const [year, month] = bs ? [bs.year, bs.month] : iso.split('-').map(Number);
  const at = (index: number) => ({ year: Math.floor(index / 12), month: (index % 12) + 1 });
  const index = year! * 12 + month! - 1 + offset;
  const first = at(index);
  const startOf = (d: { year: number; month: number }) =>
    bs ? fromBS({ ...d, day: 1 }) : `${d.year}-${String(d.month).padStart(2, '0')}-01`;
  const start = startOf(first);
  const next = startOf(at(index + 1));
  if (!start || !next) return null;
  const name = bs
    ? BS_MONTHS[first.month - 1]!
    : new Intl.DateTimeFormat('en-GB', { month: 'long', timeZone: 'UTC' }).format(
        Date.UTC(first.year, first.month - 1, 1),
      );
  return { label: `${name} ${first.year}`, start, end: addDays(next, -1) };
}

/** The latest months in the school's calendar, newest first, as AD date ranges. */
export function recentMonths(today: string, display: DateDisplay, count = 12): Span[] {
  return Array.from({ length: count }, (_, back) => monthOf(today, display, -back)).filter(
    (month) => month !== null,
  );
}
