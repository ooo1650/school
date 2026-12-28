import type { TFunction } from 'i18next';
import { z } from 'zod';
import type { IconName } from '@/components/Icon';
import type { FormConfig } from '@/components/ResourcePage';
import { addDays, weekdayOf } from '@/lib/dates';
import { optionalText, requiredText } from '@/lib/schema';

export type Kind = 'holiday' | 'event' | 'notice' | 'exam' | 'homework' | 'lesson' | 'task';

export interface CalendarItem {
  kind: Kind;
  id: number;
  title: string;
  detail: string;
  start_date: string;
  end_date: string;
  start_time: string | null;
  end_time: string | null;
  cover: boolean;
  done: boolean;
}

export interface Task {
  id: number;
  title: string;
  notes: string;
  date: string | null;
  time: string | null;
  done: boolean;
}

interface KindStyle {
  icon: IconName;
  chip: string;
  dot: string;
  /** Needed to see this kind at all. */
  permission?: string;
  /** Where the full record is. */
  to?: string;
}

/** In the order a day lists them. Each has an icon, so colour is never the only sign. */
export const KINDS: Record<Kind, KindStyle> = {
  holiday: { icon: 'home', chip: 'bg-red-50 text-red-900', dot: 'bg-red-600' },
  event: {
    icon: 'calendar',
    chip: 'bg-amber-50 text-amber-950',
    dot: 'bg-amber-500',
    permission: 'communication.view',
    to: '/events',
  },
  notice: {
    icon: 'message',
    chip: 'bg-violet-50 text-violet-900',
    dot: 'bg-violet-600',
    permission: 'communication.view',
    to: '/notices',
  },
  exam: {
    icon: 'award',
    chip: 'bg-pink-50 text-pink-900',
    dot: 'bg-pink-600',
    permission: 'exams.view',
  },
  homework: {
    icon: 'book',
    chip: 'bg-emerald-50 text-emerald-900',
    dot: 'bg-emerald-600',
    permission: 'homework.view',
    to: '/homework',
  },
  task: { icon: 'check', chip: 'bg-slate-100 text-slate-900', dot: 'bg-slate-600' },
  lesson: {
    icon: 'clipboard',
    chip: 'bg-sky-50 text-sky-900',
    dot: 'bg-sky-600',
    permission: 'timetable.view',
    to: '/timetable',
  },
};

export const KIND_ORDER = Object.keys(KINDS) as Kind[];

export const shortTime = (time: string | null) => time?.slice(0, 5) ?? '';

/** Whole weeks, Sunday first, covering these dates. */
export function weeksOf(start: string, end: string): string[][] {
  const weeks: string[][] = [];
  for (let day = addDays(start, -weekdayOf(start)); day <= end; day = addDays(day, 7))
    weeks.push(Array.from({ length: 7 }, (_, offset) => addDays(day, offset)));
  return weeks;
}

export const itemsOn = (items: CalendarItem[], day: string) =>
  items
    .filter((item) => item.start_date <= day && day <= item.end_date)
    .sort(
      (a, b) =>
        KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind) ||
        shortTime(a.start_time).localeCompare(shortTime(b.start_time)),
    );

const schema = z
  .object({
    title: requiredText(150),
    date: z.string(),
    time: z.string(),
    notes: optionalText(1000),
  })
  .refine((v) => !v.time || v.date, { path: ['date'], message: 'validation.timeNeedsDate' });

export const taskForm = (t: TFunction, task: Partial<Task>): FormConfig => ({
  schema,
  defaults: {
    title: task.title ?? '',
    date: task.date ?? '',
    time: shortTime(task.time ?? null),
    notes: task.notes ?? '',
  },
  fields: [
    { name: 'title', label: t('tasks.what') },
    {
      name: 'date',
      label: t('field.date'),
      type: 'date',
      optional: true,
      help: t('tasks.dateHelp'),
    },
    { name: 'time', label: t('tasks.time'), type: 'time', optional: true },
    { name: 'notes', label: t('tasks.notes'), type: 'textarea', optional: true },
  ],
  toBody: (values) => ({ ...values, date: values.date || null, time: values.time || null }),
});
