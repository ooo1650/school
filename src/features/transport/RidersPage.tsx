import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { Badge } from '@/components/Badge';
import { ResourcePage } from '@/components/ResourcePage';
import { api } from '@/lib/api';
import { requiredId } from '@/lib/schema';
import { useCan, useDates } from '@/lib/session';
import { sources } from '../shared';
import type { Stop } from './StopsPage';

interface Rider {
  id: number;
  student_name: string;
  stop_detail: Stop;
  driver_name: string;
  driver_phone: string;
  start_date: string;
  end_date: string | null;
}

export default function RidersPage() {
  const { t } = useTranslation();
  const dates = useDates();
  const canManage = useCan()({ permission: 'transport.manage' });
  return (
    <ResourcePage<Rider>
      title={t('nav.riders')}
      text={canManage ? t('transport.ridersText') : undefined}
      trail={[t('nav.transportGroup')]}
      endpoint="/riders/"
      manage="transport.manage"
      searchable={canManage}
      addLabel={t('transport.give')}
      create={{
        schema: z.object({ student: requiredId(), stop: requiredId() }),
        defaults: { student: '', stop: '' },
        fields: [
          {
            name: 'student',
            label: t('field.student'),
            type: 'search',
            source: sources.students,
          },
          {
            name: 'stop',
            label: t('transport.stop'),
            type: 'select',
            source: {
              endpoint: '/bus-stops/',
              params: { is_active: true },
              label: (row: Stop) => `${row.name} (${row.vehicle_number})`,
            },
          },
        ],
      }}
      filters={
        canManage
          ? [
              {
                name: 'end_date__isnull',
                label: t('field.status'),
                options: [
                  { value: 'true', label: t('state.now') },
                  { value: 'false', label: t('state.ended') },
                ],
              },
            ]
          : []
      }
      columns={[
        {
          key: 'student',
          label: t('field.student'),
          sort: 'student__full_name',
          render: (r) => <strong className="font-medium">{r.student_name}</strong>,
        },
        {
          key: 'stop',
          label: t('transport.stop'),
          render: (r) => (
            <>
              {r.stop_detail.name}
              <span className="block text-sm text-slate-600 tabular-nums">
                {t('transport.times', {
                  pickup: r.stop_detail.pickup_time.slice(0, 5),
                  drop: r.stop_detail.drop_time.slice(0, 5),
                })}
              </span>
            </>
          ),
        },
        {
          key: 'vehicle',
          label: t('transport.vehicle'),
          render: (r) => (
            <>
              {r.stop_detail.vehicle_number}
              <span className="block text-sm">
                {r.driver_name}{' '}
                <a href={`tel:${r.driver_phone}`} className="text-brand-700 underline">
                  {r.driver_phone}
                </a>
              </span>
            </>
          ),
        },
        {
          key: 'since',
          label: t('state.since'),
          sort: 'start_date',
          render: (r) =>
            r.end_date ? (
              <Badge>{t('state.endedOn', { date: dates.date(r.end_date) })}</Badge>
            ) : (
              dates.date(r.start_date)
            ),
        },
      ]}
      rowActions={[
        {
          label: t('transport.end'),
          confirm: t('transport.endText'),
          danger: true,
          visible: (r) => !r.end_date,
          run: (r) => api.post(`/riders/${r.id}/end/`),
        },
      ]}
    />
  );
}
