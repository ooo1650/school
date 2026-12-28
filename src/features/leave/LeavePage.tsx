import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { Badge } from '@/components/Badge';
import { ResourcePage } from '@/components/ResourcePage';
import { api } from '@/lib/api';
import { optionalId, optionalText, requiredDate, requiredId, requiredText } from '@/lib/schema';
import { useCan, useDates } from '@/lib/session';
import { sources } from '../shared';

interface Leave {
  id: number;
  staff_name: string;
  leave_type_name: string;
  start_date: string;
  end_date: string;
  days: number;
  reason: string;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  decision_note: string;
}

const TONES = { pending: 'amber', approved: 'green', rejected: 'red', cancelled: 'grey' } as const;
const shape = {
  leave_type: requiredId(),
  start_date: requiredDate(),
  end_date: requiredDate(),
  reason: requiredText(300),
};
const ordered = (v: { start_date: string; end_date: string }) => v.end_date >= v.start_date;
const problem = { path: ['end_date'], message: 'validation.dateOrder' };
const ownSchema = z.object(shape).refine(ordered, problem);
const adminSchema = z.object({ ...shape, staff: optionalId() }).refine(ordered, problem);
const noteSchema = z.object({ note: optionalText(300) });

function Balances() {
  const { t } = useTranslation();
  const query = useQuery({
    queryKey: ['resource', 'leave-balance'],
    queryFn: () =>
      api.get<{ id: number; name: string; allowed: number | null; taken: number }[]>(
        '/leave-requests/balance/',
      ),
  });
  if (!query.data?.length) return null;
  return (
    <dl className="mb-6 flex flex-wrap gap-x-10 gap-y-4 rounded-xl border border-slate-200 bg-white p-5">
      {query.data.map((row) => (
        <div key={row.id} className="flex flex-col-reverse">
          <dt className="text-slate-600">{row.name}</dt>
          <dd className="text-2xl font-semibold tabular-nums">
            {row.allowed === null
              ? t('leave.taken', { count: row.taken })
              : t('leave.left', { count: Math.max(row.allowed - row.taken, 0) })}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export default function LeavePage() {
  const { t } = useTranslation();
  const dates = useDates();
  const isAdmin = useCan()({ permission: 'leave.manage' });
  const note = {
    schema: noteSchema,
    defaults: { note: '' },
    fields: [{ name: 'note', label: t('fees.note'), optional: true }],
  };
  return (
    <ResourcePage<Leave>
      title={t('nav.leave')}
      text={t(isAdmin ? 'leave.adminText' : 'leave.ownText')}
      trail={[t('nav.staffGroup')]}
      endpoint="/leave-requests/"
      manage="leave.view"
      searchable={isAdmin}
      addLabel={t('leave.ask')}
      create={{
        schema: isAdmin ? adminSchema : ownSchema,
        defaults: {
          leave_type: '',
          start_date: '',
          end_date: '',
          reason: '',
          ...(isAdmin && { staff: '' }),
        },
        fields: [
          ...(isAdmin
            ? [
                {
                  name: 'staff',
                  label: t('leave.for'),
                  type: 'search' as const,
                  source: sources.staff,
                  optional: true,
                  help: t('leave.forHelp'),
                },
              ]
            : []),
          {
            name: 'leave_type',
            label: t('leave.type'),
            type: 'select',
            source: {
              endpoint: '/leave-types/',
              params: { is_active: true },
              label: (row: { name: string }) => row.name,
            },
          },
          { name: 'start_date', label: t('leave.firstDay'), type: 'date' },
          { name: 'end_date', label: t('leave.lastDay'), type: 'date', help: t('leave.daysHelp') },
          { name: 'reason', label: t('field.reason') },
        ],
        toBody: ({ staff, ...values }) => (staff ? { ...values, staff } : values),
      }}
      filters={[
        {
          name: 'status',
          label: t('field.status'),
          options: Object.keys(TONES).map((value) => ({ value, label: t(`leave.${value}`) })),
        },
      ]}
      columns={[
        ...(isAdmin
          ? [
              {
                key: 'staff',
                label: t('field.fullName'),
                render: (r: Leave) => <strong className="font-medium">{r.staff_name}</strong>,
              },
            ]
          : []),
        { key: 'type', label: t('leave.type'), render: (r) => r.leave_type_name },
        {
          key: 'dates',
          label: t('field.date'),
          sort: 'start_date',
          render: (r) => (
            <>
              {r.start_date === r.end_date
                ? dates.date(r.start_date)
                : `${dates.date(r.start_date)} – ${dates.date(r.end_date)}`}
              <span className="block text-sm text-slate-600">
                {t('leave.schoolDays', { count: r.days })}
              </span>
            </>
          ),
        },
        { key: 'reason', label: t('field.reason'), render: (r) => r.reason },
        {
          key: 'status',
          label: t('field.status'),
          render: (r) => (
            <>
              <Badge tone={TONES[r.status]}>{t(`leave.${r.status}`)}</Badge>
              {r.decision_note && <span className="block text-sm">{r.decision_note}</span>}
            </>
          ),
        },
      ]}
      rowActions={[
        {
          label: t('leave.approve'),
          confirm: t('leave.approveText'),
          form: note,
          visible: (r) => isAdmin && r.status === 'pending',
          run: (r, body) => api.post(`/leave-requests/${r.id}/approve/`, body),
          done: t('leave.approved'),
        },
        {
          label: t('leave.reject'),
          confirm: t('leave.rejectText'),
          form: note,
          danger: true,
          visible: (r) => isAdmin && r.status === 'pending',
          run: (r, body) => api.post(`/leave-requests/${r.id}/reject/`, body),
          done: t('leave.rejected'),
        },
        {
          label: t('leave.cancel'),
          confirm: t('leave.cancelText'),
          danger: true,
          visible: (r) => r.status === 'pending' || (isAdmin && r.status === 'approved'),
          run: (r) => api.post(`/leave-requests/${r.id}/cancel/`),
          done: t('leave.cancelled'),
        },
      ]}
    >
      <Balances />
    </ResourcePage>
  );
}
