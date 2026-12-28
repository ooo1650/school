import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { z } from 'zod';
import { AsyncButton } from '@/components/AsyncButton';
import { useOptions } from '@/components/fields';
import { Form } from '@/components/Form';
import { Modal } from '@/components/Modal';
import { PageHeader } from '@/components/PageHeader';
import { Picker } from '@/components/Picker';
import { EmptyState, ErrorState, ListSkeleton } from '@/components/states';
import { useToast } from '@/components/Toast';
import { api, listAll } from '@/lib/api';
import { optionalText, requiredId } from '@/lib/schema';
import { useCan, useSession } from '@/lib/session';
import { sources, todayIn } from '../shared';

export interface Period {
  id: number;
  name: string;
  start_time: string;
  end_time: string;
  is_break: boolean;
}

interface Lesson {
  id: number;
  academic_year: number;
  section: number;
  section_name: string;
  weekday: number;
  period: number;
  subject: number;
  subject_name: string;
  teacher: number;
  teacher_name: string;
  room: string | null;
}

interface Slot {
  weekday: number;
  period: Period;
  lesson?: Lesson;
}

const schema = z.object({
  subject: requiredId(),
  teacher: requiredId(),
  room: optionalText(40),
});

/** Sunday first, the way Nepali calendars are printed. */
const WEEK = [7, 1, 2, 3, 4, 5, 6];

/** Lessons this teacher was asked to cover today. Hidden when there are none. */
function CoverToday() {
  const { t } = useTranslation();
  const session = useSession();
  const date = todayIn(session.school?.timezone);
  const query = useQuery({
    queryKey: ['cover', 'mine', date],
    queryFn: () =>
      listAll<{ id: number; lesson_detail: Lesson & { period_name: string } }>('/substitutions/', {
        date,
        teacher: session.user.id,
      }),
  });
  if (!query.data?.length) return null;
  return (
    <section className="mb-6 rounded-xl border border-amber-300 bg-amber-50 p-5 text-amber-950">
      <h2 className="text-lg font-semibold">{t('timetable.coverToday')}</h2>
      <ul className="mt-1">
        {query.data.map(({ id, lesson_detail: lesson }) => (
          <li key={id}>
            {t('timetable.coverLine', {
              period: lesson.period_name,
              section: lesson.section_name,
              subject: lesson.subject_name,
              teacher: lesson.teacher_name,
            })}
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function TimetablePage() {
  const { t } = useTranslation();
  const session = useSession();
  const can = useCan();
  const canManage = can({ permission: 'timetable.manage' });
  const isTeacher = session.roles.includes('teacher');
  const seesSections = can({ permission: 'academics.view' });
  const client = useQueryClient();
  const toast = useToast();
  const [chosen, setSection] = useState('');
  const [slot, setSlot] = useState<Slot | null>(null);
  const today = new Date(`${todayIn(session.school?.timezone)}T00:00`).getDay() || 7;
  const [day, setDay] = useState(today);

  const setup = useQuery({
    queryKey: ['timetable-setup'],
    queryFn: async () => {
      const [periods, years] = await Promise.all([
        listAll<Period>('/periods/'),
        seesSections
          ? listAll<{ id: number; is_current: boolean }>('/academic-years/', { is_active: true })
          : [],
      ]);
      return { periods, year: years.find((year) => year.is_current)?.id };
    },
  });
  // Staff who don't teach start on the first section; teachers on their own lessons. Families only receive their own section.
  const first = useOptions(seesSections && !isTeacher ? sources.sections : undefined);
  const section = chosen || (first.options?.[0]?.value ?? '');
  const mine = !section && isTeacher;
  const params = {
    academic_year: setup.data?.year,
    ...(section ? { section } : mine ? { teacher: session.user.id } : {}),
  };
  const lessons = useQuery({
    queryKey: ['timetable', params],
    enabled: setup.isSuccess && (!seesSections || !!section || mine),
    queryFn: () => listAll<Lesson>('/lessons/', params),
  });
  const refresh = async (message: string) => {
    await client.invalidateQueries({ queryKey: ['timetable'] });
    setSlot(null);
    toast(message);
  };

  const daysOff = session.school?.weekly_days_off ?? [];
  const days = WEEK.filter(
    (n) => !daysOff.includes(n) || lessons.data?.some((lesson) => lesson.weekday === n),
  );
  const shownDay = days.includes(day) ? day : days[0]!;
  const at = (weekday: number, period: Period) =>
    lessons.data?.filter((l) => l.weekday === weekday && l.period === period.id) ?? [];
  const editable = canManage && !!section;

  const cell = (weekday: number, period: Period) => {
    if (period.is_break) return <span className="text-slate-600">{period.name}</span>;
    const found = at(weekday, period);
    const content = found.map((lesson) => (
      <span key={lesson.id} className="block">
        <strong className="block font-semibold">{lesson.subject_name}</strong>
        <span className="block text-sm text-slate-600">
          {mine ? lesson.section_name : lesson.teacher_name}
          {lesson.room && ` · ${lesson.room}`}
        </span>
      </span>
    ));
    if (!editable) return found.length ? content : <span className="text-slate-500">–</span>;
    return (
      <button
        type="button"
        onClick={() => setSlot({ weekday, period, lesson: found[0] })}
        aria-label={t(found.length ? 'timetable.changeSlot' : 'timetable.addSlot', {
          day: t(`weekday.${weekday}`),
          period: period.name,
        })}
        className={`min-h-14 w-full rounded-lg px-2 py-1 hover:bg-brand-50 ${found.length ? 'text-left' : 'border border-dashed border-slate-300 text-center text-slate-600'}`}
      >
        {found.length ? content : '+'}
      </button>
    );
  };
  const time = (period: Period) =>
    `${period.start_time.slice(0, 5)} – ${period.end_time.slice(0, 5)}`;

  return (
    <>
      <PageHeader title={t('nav.timetable')} trail={[t('nav.teachingGroup')]} />
      {isTeacher && <CoverToday />}
      <section className="rounded-xl border border-slate-200 bg-white">
        {seesSections && (
          <div className="border-b border-slate-200 p-4 sm:grid sm:grid-cols-3">
            <Picker
              label={t('field.section')}
              emptyLabel={isTeacher ? t('timetable.mine') : undefined}
              value={section}
              source={sources.sections}
              onChange={setSection}
            />
          </div>
        )}
        {(setup.isPending || lessons.isLoading) && <ListSkeleton />}
        {(setup.isError || lessons.isError) && (
          <ErrorState
            error={setup.error ?? lessons.error}
            onRetry={() => void (setup.isError ? setup : lessons).refetch()}
          />
        )}
        {setup.data && !setup.data.periods.length && (
          <EmptyState text={t('timetable.noPeriods')}>
            {canManage && (
              <Link to="/timetable/periods" className="rounded text-brand-700 underline">
                {t('timetable.setPeriods')}
              </Link>
            )}
          </EmptyState>
        )}
        {setup.isSuccess && !!setup.data.periods.length && !lessons.isEnabled && (
          <p className="px-4 py-12 text-center text-slate-600">{t('timetable.choose')}</p>
        )}
        {lessons.data && !!setup.data?.periods.length && (
          <>
            {/* One day at a time on phones; the whole week from tablets up. */}
            <div className="md:hidden">
              <div className="flex gap-1 overflow-x-auto border-b border-slate-200 p-3">
                {days.map((n) => (
                  <button
                    key={n}
                    type="button"
                    aria-pressed={n === shownDay}
                    onClick={() => setDay(n)}
                    className={`min-h-11 shrink-0 rounded-lg px-3 font-medium ${n === shownDay ? 'bg-brand-700 text-white' : 'bg-slate-100'}`}
                  >
                    {t(`weekday.${n}`).slice(0, 3)}
                  </button>
                ))}
              </div>
              <ul className="divide-y divide-slate-200">
                {setup.data.periods.map((period) => (
                  <li key={period.id} className="grid grid-cols-[6.5rem_1fr] gap-3 px-4 py-3">
                    <span>
                      {period.name}
                      <span className="block text-sm text-slate-600 tabular-nums">
                        {time(period)}
                      </span>
                    </span>
                    <div>{cell(shownDay, period)}</div>
                  </li>
                ))}
              </ul>
            </div>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full table-fixed text-left">
                <caption className="sr-only">{t('nav.timetable')}</caption>
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="w-32 px-4 py-3 text-sm font-semibold">{t('timetable.time')}</th>
                    {days.map((n) => (
                      <th
                        key={n}
                        className={`px-3 py-3 text-sm font-semibold ${n === today ? 'bg-brand-50 text-brand-800' : ''}`}
                      >
                        {t(`weekday.${n}`)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {setup.data.periods.map((period) => (
                    <tr key={period.id} className={period.is_break ? 'bg-slate-50' : ''}>
                      <th scope="row" className="px-4 py-3 align-top font-medium">
                        {period.name}
                        <span className="block text-sm font-normal text-slate-600 tabular-nums">
                          {time(period)}
                        </span>
                      </th>
                      {days.map((n) => (
                        <td
                          key={n}
                          className={`px-2 py-2 align-top ${n === today && !period.is_break ? 'bg-brand-50' : ''}`}
                        >
                          {cell(n, period)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
      {slot && (
        <Modal
          title={`${t(`weekday.${slot.weekday}`)}, ${slot.period.name}`}
          onClose={() => setSlot(null)}
        >
          <Form
            schema={schema}
            defaultValues={{
              subject: String(slot.lesson?.subject ?? ''),
              teacher: String(slot.lesson?.teacher ?? ''),
              room: slot.lesson?.room ?? '',
            }}
            fields={[
              {
                name: 'subject',
                label: t('field.subject'),
                type: 'select',
                source: sources.subjects,
              },
              {
                name: 'teacher',
                label: t('field.teacher'),
                type: 'select',
                source: sources.teachers,
              },
              {
                name: 'room',
                label: t('timetable.room'),
                optional: true,
                help: t('timetable.roomHelp'),
              },
            ]}
            submitLabel={t('action.save')}
            onSubmit={async (values) => {
              if (slot.lesson) await api.patch(`/lessons/${slot.lesson.id}/`, values);
              else
                await api.post('/lessons/', {
                  ...values,
                  academic_year: setup.data!.year,
                  section: Number(section),
                  weekday: slot.weekday,
                  period: slot.period.id,
                });
              await refresh(t('form.saved'));
            }}
            onCancel={() => setSlot(null)}
          />
          {slot.lesson && (
            <div className="mt-4 border-t border-slate-200 pt-4">
              <AsyncButton
                label={t('timetable.clear')}
                run={async () => {
                  await api.delete(`/lessons/${slot.lesson!.id}/`);
                  await refresh(t('form.deleted'));
                }}
              />
            </div>
          )}
        </Modal>
      )}
    </>
  );
}
