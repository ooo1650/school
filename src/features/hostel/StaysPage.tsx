import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { Badge } from '@/components/Badge';
import { ResourcePage } from '@/components/ResourcePage';
import { api } from '@/lib/api';
import { requiredId } from '@/lib/schema';
import { useCan, useDates } from '@/lib/session';
import { sources } from '../shared';
import type { Room } from './RoomsPage';

interface Stay {
  id: number;
  student_name: string;
  room_name: string;
  start_date: string;
  end_date: string | null;
}

export default function StaysPage() {
  const { t } = useTranslation();
  const dates = useDates();
  const canManage = useCan()({ permission: 'hostel.manage' });
  return (
    <ResourcePage<Stay>
      title={t('nav.stays')}
      text={canManage ? t('hostel.text') : undefined}
      trail={[t('nav.hostelGroup')]}
      endpoint="/hostel-stays/"
      manage="hostel.manage"
      searchable={canManage}
      addLabel={t('hostel.give')}
      create={{
        schema: z.object({ student: requiredId(), room: requiredId() }),
        defaults: { student: '', room: '' },
        fields: [
          {
            name: 'student',
            label: t('field.student'),
            type: 'search',
            source: sources.students,
          },
          {
            name: 'room',
            label: t('hostel.room'),
            type: 'select',
            source: {
              endpoint: '/hostel-rooms/',
              params: { is_active: true },
              label: (row: Room) =>
                `${row.building} ${row.number} · ${t('hostel.free', { count: row.beds - row.occupied })}`,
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
        { key: 'room', label: t('hostel.room'), render: (r) => r.room_name },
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
          label: t('hostel.end'),
          confirm: t('hostel.endText'),
          danger: true,
          visible: (r) => !r.end_date,
          run: (r) => api.post(`/hostel-stays/${r.id}/end/`),
        },
      ]}
    />
  );
}
