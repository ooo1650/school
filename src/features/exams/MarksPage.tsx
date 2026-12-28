import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/Button';
import { inputClass } from '@/components/fields';
import { PageHeader } from '@/components/PageHeader';
import { Picker } from '@/components/Picker';
import { EmptyState, errorMessage, ErrorState, LoadingState } from '@/components/states';
import { useToast } from '@/components/Toast';
import { api, ApiError, listAll } from '@/lib/api';
import { useCan, useSession } from '@/lib/session';
import { examSource, trimMarks } from './model';

interface Paper {
  id: number;
  school_class: number;
  class_name: string;
  subject: number;
  subject_name: string;
  theory_full: string;
  practical_full: string;
}
interface Row {
  enrolment: number;
  student_name: string;
  roll_no: number | null;
  theory: string | null;
  practical: string | null;
  is_absent: boolean;
}
interface Sheet {
  locked: boolean;
  paper: Paper;
  rows: Row[];
}
interface Entry {
  theory: string;
  practical: string;
  is_absent: boolean;
}
interface Section {
  id: number;
  name: string;
  school_class: number;
}

const NUMBER = /^\d+(\.\d{1,2})?$/;

function MarksSheet({ sheet, section }: { sheet: Sheet; section: string }) {
  const { t } = useTranslation();
  const client = useQueryClient();
  const toast = useToast();
  const { paper, locked } = sheet;
  const hasPractical = Number(paper.practical_full) > 0;
  const [entries, setEntries] = useState<Record<number, Entry>>(() =>
    Object.fromEntries(
      sheet.rows.map((row) => [
        row.enrolment,
        {
          theory: row.theory === null ? '' : trimMarks(row.theory),
          practical: row.practical === null ? '' : trimMarks(row.practical),
          is_absent: row.is_absent,
        },
      ]),
    ),
  );
  const change = (id: number, patch: Partial<Entry>) =>
    setEntries((all) => ({ ...all, [id]: { ...all[id]!, ...patch } }));

  const invalid = (value: string, full: string) =>
    value !== '' && (!NUMBER.test(value) || Number(value) > Number(full));
  const started = (entry: Entry) => entry.is_absent || !!entry.theory || !!entry.practical;
  const problemWith = (entry: Entry) => {
    if (entry.is_absent || !started(entry)) return null;
    if (invalid(entry.theory, paper.theory_full))
      return t('exams.max', { full: trimMarks(paper.theory_full) });
    if (hasPractical && invalid(entry.practical, paper.practical_full))
      return t('exams.max', { full: trimMarks(paper.practical_full) });
    if (!entry.theory || (hasPractical && !entry.practical)) return t('exams.incomplete');
    return null;
  };

  const ready = sheet.rows.filter((row) => started(entries[row.enrolment]!));
  const mutation = useMutation({
    mutationFn: () =>
      api.post<Sheet>('/marks/', {
        exam_subject: paper.id,
        section: Number(section),
        rows: ready.map((row) => {
          const entry = entries[row.enrolment]!;
          return entry.is_absent
            ? { enrolment: row.enrolment, is_absent: true }
            : {
                enrolment: row.enrolment,
                theory: entry.theory,
                practical: hasPractical ? entry.practical : '0',
              };
        }),
      }),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ['marks'] });
      toast(t('exams.marksSaved', { count: ready.length }));
    },
  });
  const serverRows =
    mutation.error instanceof ApiError
      ? (mutation.error.fields?.rows as Record<string, string[]> | undefined)
      : undefined;
  const hasProblems = sheet.rows.some((row) => problemWith(entries[row.enrolment]!));

  if (!sheet.rows.length) return <EmptyState text={t('exams.noStudents')} />;
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        mutation.mutate();
      }}
    >
      {locked && (
        <p role="status" className="border-b border-slate-200 bg-brand-50 px-4 py-3">
          {t('exams.lockedText')}
        </p>
      )}
      <ul className="divide-y divide-slate-200">
        {sheet.rows.map((row) => {
          const entry = entries[row.enrolment]!;
          const problem = problemWith(entry) ?? serverRows?.[row.enrolment]?.[0];
          const errorId = `marks-error-${row.enrolment}`;
          const input = (field: 'theory' | 'practical', full: string) => (
            <label className="flex w-24 flex-col text-sm text-slate-600">
              {t(`exams.${field}`)} / {trimMarks(full)}
              <input
                inputMode="decimal"
                autoComplete="off"
                aria-label={t(`exams.${field}For`, { name: row.student_name })}
                aria-invalid={!!problem}
                aria-describedby={problem ? errorId : undefined}
                value={entry[field]}
                disabled={locked || entry.is_absent}
                onChange={(event) => change(row.enrolment, { [field]: event.target.value.trim() })}
                className={`${inputClass} text-slate-900 disabled:bg-slate-100`}
              />
            </label>
          );
          return (
            <li
              key={row.enrolment}
              className="grid gap-x-4 gap-y-2 px-4 py-3 md:grid-cols-[1fr_auto] md:items-center"
            >
              <div>
                <p className="font-medium">
                  <span className="mr-2 text-slate-600 tabular-nums">{row.roll_no ?? '–'}</span>
                  {row.student_name}
                </p>
                {problem && (
                  <p id={errorId} role="alert" className="text-sm text-red-700">
                    {problem}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap items-end gap-3">
                {input('theory', paper.theory_full)}
                {hasPractical && input('practical', paper.practical_full)}
                <label className="flex min-h-11 items-center gap-2">
                  <input
                    type="checkbox"
                    className="size-5 accent-brand-700"
                    checked={entry.is_absent}
                    disabled={locked}
                    aria-label={t('exams.absentFor', { name: row.student_name })}
                    onChange={(event) => change(row.enrolment, { is_absent: event.target.checked })}
                  />
                  {t('exams.absent')}
                </label>
              </div>
            </li>
          );
        })}
      </ul>
      {!locked && (
        <div className="sticky bottom-[var(--tabbar)] flex flex-wrap items-center justify-end gap-3 border-t border-slate-200 bg-white px-4 py-3 lg:rounded-b-2xl">
          {mutation.isError && !serverRows && (
            <p role="alert" className="text-red-700">
              {errorMessage(mutation.error, t('state.errorText'))}
            </p>
          )}
          <span className="text-sm text-slate-600">
            {t('exams.progress', { done: ready.length, count: sheet.rows.length })}
          </span>
          <Button type="submit" busy={mutation.isPending} disabled={!ready.length || hasProblems}>
            {t('exams.saveMarks')}
          </Button>
        </div>
      )}
    </form>
  );
}

export default function MarksPage() {
  const { t } = useTranslation();
  const session = useSession();
  const canManage = useCan()({ permission: 'exams.manage' });
  const [exam, setExam] = useState('');
  const [paperId, setPaperId] = useState('');
  const [section, setSection] = useState('');

  const setup = useQuery({
    queryKey: ['marks-setup', exam, session.user.id],
    enabled: !!exam,
    queryFn: async () => {
      const [papers, sections, assignments] = await Promise.all([
        listAll<Paper>('/exam-subjects/', { exam }),
        listAll<Section>('/sections/', { is_active: true }),
        canManage
          ? null
          : listAll<{ section: number; subject: number }>('/teacher-assignments/', {}),
      ]);
      return { papers, sections, assignments };
    },
  });
  // Teachers are only offered the subjects and sections they teach.
  const teaches = (paper: Paper, target: Section) =>
    target.school_class === paper.school_class &&
    (!setup.data?.assignments ||
      setup.data.assignments.some((a) => a.section === target.id && a.subject === paper.subject));
  const papers = (setup.data?.papers ?? []).filter((paper) =>
    setup.data!.sections.some((target) => teaches(paper, target)),
  );
  const paper = papers.find((item) => String(item.id) === paperId);
  const sections = paper ? setup.data!.sections.filter((target) => teaches(paper, target)) : [];

  const sheet = useQuery({
    queryKey: ['marks', paperId, section],
    enabled: !!paper && !!section,
    queryFn: () => api.get<Sheet>('/marks/', { exam_subject: paperId, section }),
  });

  return (
    <>
      <PageHeader
        title={t('nav.marks')}
        text={t('exams.marksText')}
        trail={[t('nav.examsGroup')]}
      />
      <section className="card bleed">
        <div className="grid gap-3 border-b border-slate-200 p-4 sm:grid-cols-3">
          <Picker
            label={t('exams.exam')}
            value={exam}
            source={examSource}
            onChange={(value) => {
              setExam(value);
              setPaperId('');
              setSection('');
            }}
          />
          <Picker
            label={t('field.subject')}
            value={paperId}
            disabled={!papers.length}
            options={papers.map((item) => ({
              value: String(item.id),
              label: `${item.class_name}: ${item.subject_name}`,
            }))}
            onChange={(value) => {
              setPaperId(value);
              setSection('');
            }}
          />
          <Picker
            label={t('field.section')}
            value={section}
            disabled={!paper}
            options={sections.map((item) => ({ value: String(item.id), label: item.name }))}
            onChange={setSection}
          />
        </div>
        {setup.isError && <ErrorState error={setup.error} onRetry={() => void setup.refetch()} />}
        {setup.data && !papers.length && <EmptyState text={t('exams.noPapers')} />}
        {(setup.isLoading || sheet.isLoading) && <LoadingState />}
        {!sheet.isEnabled && !setup.isLoading && (!exam || papers.length > 0) && (
          <p className="px-4 py-12 text-center text-slate-600">{t('exams.choose')}</p>
        )}
        {sheet.isError && <ErrorState error={sheet.error} onRetry={() => void sheet.refetch()} />}
        {sheet.data && (
          <MarksSheet key={`${paperId}-${section}`} sheet={sheet.data} section={section} />
        )}
      </section>
    </>
  );
}
