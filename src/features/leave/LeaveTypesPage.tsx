import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { ResourcePage } from '@/components/ResourcePage';
import { optionalInt, requiredText } from '@/lib/schema';
import { activeColumn, activeFilter, archiveActions } from '../archive';

interface LeaveType {
  id: number;
  name: string;
  days_per_year: number | null;
  is_active: boolean;
}

export default function LeaveTypesPage() {
  const { t } = useTranslation();
  const form = {
    schema: z.object({ name: requiredText(60), days_per_year: optionalInt() }),
    defaults: { name: '', days_per_year: '' },
    fields: [
      { name: 'name', label: t('field.name') },
      {
        name: 'days_per_year',
        label: t('leave.perYear'),
        type: 'number' as const,
        optional: true,
        help: t('leave.perYearHelp'),
      },
    ],
  };
  return (
    <ResourcePage<LeaveType>
      title={t('nav.leaveTypes')}
      addLabel={t('add.leaveTypes')}
      trail={[t('nav.staffGroup')]}
      endpoint="/leave-types/"
      manage="leave.manage"
      create={form}
      edit={form}
      filters={[activeFilter(t)]}
      columns={[
        { key: 'name', label: t('field.name'), sort: 'name', render: (r) => r.name },
        {
          key: 'days',
          label: t('leave.perYear'),
          render: (r) => r.days_per_year ?? t('leave.noLimit'),
        },
        activeColumn(t),
      ]}
      rowActions={archiveActions(t, '/leave-types/')}
    />
  );
}
