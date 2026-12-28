import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/Button';
import { inputClass } from '@/components/fields';
import { PageHeader } from '@/components/PageHeader';
import { Picker } from '@/components/Picker';
import { EmptyState, errorMessage, ErrorState, LoadingState } from '@/components/states';
import { useToast } from '@/components/Toast';
import { api, listAll } from '@/lib/api';
import { sources } from '../shared';
import type { Enrolment } from './model';

const OUTCOMES = ['promote', 'repeat', 'graduate', 'skip'] as const;
type Outcome = (typeof OUTCOMES)[number];

export default function PromotionPage() {
  const { t } = useTranslation();
  const client = useQueryClient();
  const toast = useToast();
  const [fromYear, setFromYear] = useState('');
  const [section, setSection] = useState('');
  const [toYear, setToYear] = useState('');
  const [toSection, setToSection] = useState('');
  const [outcomes, setOutcomes] = useState<Record<number, Outcome>>({});

  const query = useQuery({
    queryKey: ['promotion', fromYear, section],
    queryFn: () =>
      listAll<Enrolment>('/enrolments/', {
        academic_year: fromYear,
        section,
        status: 'active',
        ordering: 'roll_no',
      }),
    enabled: !!fromYear && !!section,
  });
  const outcomeOf = (id: number) => outcomes[id] ?? 'promote';
  const chosen = (query.data ?? []).filter((row) => outcomeOf(row.id) !== 'skip');
  const needsSection = chosen.some((row) => outcomeOf(row.id) === 'promote');

  const mutation = useMutation({
    mutationFn: () =>
      api.post<Record<string, number>>('/students/promote/', {
        to_year: Number(toYear),
        decisions: chosen.map((row) => {
          const outcome = outcomeOf(row.id);
          const target = { promote: Number(toSection), repeat: row.section, graduate: null };
          return { enrolment: row.id, outcome, section: target[outcome as keyof typeof target] };
        }),
      }),
    onSuccess: async () => {
      await client.invalidateQueries({ predicate: (q) => q.queryKey[0] !== 'session' });
      setOutcomes({});
      toast(t('promotion.done', { count: chosen.length }));
    },
  });

  return (
    <>
      <PageHeader title={t('nav.promotion')} text={t('promotion.text')} />
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="grid gap-3 border-b border-slate-200 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <Picker
            label={t('promotion.fromYear')}
            value={fromYear}
            onChange={setFromYear}
            source={sources.years}
          />
          <Picker
            label={t('promotion.fromSection')}
            value={section}
            onChange={(value) => {
              setSection(value);
              setOutcomes({});
            }}
            source={sources.sections}
          />
          <Picker
            label={t('promotion.toYear')}
            value={toYear}
            onChange={setToYear}
            source={sources.years}
          />
          <Picker
            label={t('promotion.toSection')}
            value={toSection}
            onChange={setToSection}
            source={sources.sections}
          />
        </div>
        {!query.isEnabled && (
          <p className="px-4 py-12 text-center text-slate-600">{t('promotion.start')}</p>
        )}
        {query.isLoading && <LoadingState />}
        {query.isError && <ErrorState error={query.error} onRetry={() => void query.refetch()} />}
        {query.data?.length === 0 && <EmptyState text={t('promotion.none')} />}
        {!!query.data?.length && (
          <>
            <ul className="divide-y divide-slate-200">
              {query.data.map((row) => (
                <li
                  key={row.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-2"
                >
                  <span>
                    <span className="inline-block w-8 text-slate-600 tabular-nums">
                      {row.roll_no ?? '–'}
                    </span>
                    {row.student_name}
                  </span>
                  <div className="w-44">
                    <select
                      aria-label={t('promotion.outcomeFor', { name: row.student_name })}
                      value={outcomeOf(row.id)}
                      onChange={(event) =>
                        setOutcomes({ ...outcomes, [row.id]: event.target.value as Outcome })
                      }
                      className={inputClass}
                    >
                      {OUTCOMES.map((outcome) => (
                        <option key={outcome} value={outcome}>
                          {t(`promotion.${outcome}`)}
                        </option>
                      ))}
                    </select>
                  </div>
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-200 p-4">
              {mutation.isError && (
                <p role="alert" className="text-red-700">
                  {errorMessage(mutation.error, t('state.errorText'))}
                </p>
              )}
              <Button
                busy={mutation.isPending}
                disabled={!toYear || !chosen.length || (needsSection && !toSection)}
                onClick={() => mutation.mutate()}
              >
                {t('promotion.submit', { count: chosen.length })}
              </Button>
            </div>
          </>
        )}
      </section>
    </>
  );
}
