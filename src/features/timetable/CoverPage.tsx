import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DateInput } from '@/components/DateInput';
import { PageHeader } from '@/components/PageHeader';
import { Picker } from '@/components/Picker';
import { EmptyState, errorMessage, ErrorState, ListSkeleton } from '@/components/states';
import { useToast } from '@/components/Toast';
import { api, listAll } from '@/lib/api';
import { useSession } from '@/lib/session';
import { sources, todayIn } from '../shared';

interface Lesson {
  id: number;
  section_name: string;
  subject_name: string;
  period_name: string;
}
interface Cover {
  id: number;
  lesson: number;
  teacher: number;
}

function CoverRow({ lesson, date, cover }: { lesson: Lesson; date: string; cover?: Cover }) {
  const { t } = useTranslation();
  const client = useQueryClient();
  const toast = useToast();
  const [error, setError] = useState<unknown>(null);
  const free = useQuery({
    queryKey: ['cover', 'free', lesson.id, date, cover?.id],
    queryFn: () =>
      api.get<{ id: number; full_name: string }[]>('/substitutions/free-teachers/', {
        lesson: lesson.id,
        date,
      }),
  });
  // Someone already covering is no longer free, so their name is added back.
  const names = useQuery({
    queryKey: ['cover', 'names'],
    queryFn: () => listAll<{ id: number; full_name: string }>('/users/', { role: 'teacher' }),
    enabled: !!cover,
  });
  const chosen = names.data?.find((teacher) => teacher.id === cover?.teacher);
  const options = [...(chosen ? [chosen] : []), ...(free.data ?? [])].map((teacher) => ({
    value: String(teacher.id),
    label: teacher.full_name,
  }));
  const choose = async (teacher: string) => {
    setError(null);
    try {
      if (cover) await api.delete(`/substitutions/${cover.id}/`);
      if (teacher)
        await api.post('/substitutions/', { lesson: lesson.id, date, teacher: Number(teacher) });
      toast(t(teacher ? 'timetable.covered' : 'form.saved'));
    } catch (failure) {
      setError(failure);
    }
    await client.invalidateQueries({ queryKey: ['cover'] });
  };
  return (
    <li className="grid gap-3 px-4 py-3 sm:grid-cols-[1fr_18rem] sm:items-center">
      <div>
        <p className="font-medium">
          {lesson.period_name}: {lesson.section_name}
        </p>
        <p className="text-slate-600">{lesson.subject_name}</p>
      </div>
      <div>
        <Picker
          label={t('timetable.coveredBy')}
          value={cover ? String(cover.teacher) : ''}
          options={options}
          onChange={(value) => void choose(value)}
        />
        {free.data?.length === 0 && !cover && (
          <p className="text-sm text-slate-600">{t('timetable.nobodyFree')}</p>
        )}
        {(error || free.error) && (
          <p role="alert" className="text-sm text-red-700">
            {errorMessage(error ?? free.error, t('state.errorText'))}
          </p>
        )}
      </div>
    </li>
  );
}

/** Pick the absent teacher, then someone free for each of their lessons. */
export default function CoverPage() {
  const { t } = useTranslation();
  const id = useId();
  const [date, setDate] = useState(todayIn(useSession().school?.timezone));
  const [teacher, setTeacher] = useState('');
  const query = useQuery({
    queryKey: ['cover', 'lessons', teacher, date],
    enabled: !!teacher && !!date,
    queryFn: async () => {
      const [lessons, covers] = await Promise.all([
        listAll<Lesson>('/lessons/', {
          teacher,
          weekday: new Date(`${date}T00:00`).getDay() || 7,
        }),
        listAll<Cover>('/substitutions/', { date }),
      ]);
      return { lessons, covers };
    },
  });
  return (
    <>
      <PageHeader
        title={t('nav.cover')}
        text={t('timetable.coverText')}
        trail={[t('nav.teachingGroup')]}
      />
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="grid gap-3 border-b border-slate-200 p-4 sm:grid-cols-2 lg:pr-[25%]">
          <Picker
            label={t('timetable.absentTeacher')}
            value={teacher}
            source={sources.teachers}
            onChange={setTeacher}
          />
          <div className="flex flex-col gap-1">
            <label htmlFor={id} className="text-sm font-medium">
              {t('field.date')}
            </label>
            <DateInput id={id} label={t('field.date')} value={date} onChange={setDate} />
          </div>
        </div>
        {!teacher && (
          <p className="px-4 py-12 text-center text-slate-600">{t('timetable.chooseTeacher')}</p>
        )}
        {query.isLoading && <ListSkeleton />}
        {query.isError && <ErrorState error={query.error} onRetry={() => void query.refetch()} />}
        {query.data?.lessons.length === 0 && <EmptyState text={t('timetable.noLessons')} />}
        {!!query.data?.lessons.length && (
          <ul className="divide-y divide-slate-200">
            {query.data.lessons.map((lesson) => (
              <CoverRow
                key={lesson.id}
                lesson={lesson}
                date={date}
                cover={query.data.covers.find((cover) => cover.lesson === lesson.id)}
              />
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
