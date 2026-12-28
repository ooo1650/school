import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { ResourcePage, type FormConfig } from '@/components/ResourcePage';
import { api } from '@/lib/api';
import { requiredText } from '@/lib/schema';
import type { Period } from './TimetablePage';

const schema = z.object({
  name: requiredText(40),
  start_time: requiredText(),
  end_time: requiredText(),
  is_break: z.boolean(),
});

export default function PeriodsPage() {
  const { t } = useTranslation();
  const form: FormConfig = {
    schema,
    defaults: { name: '', start_time: '', end_time: '', is_break: false },
    fields: [
      { name: 'name', label: t('field.name'), help: t('timetable.periodHelp') },
      { name: 'start_time', label: t('timetable.starts'), type: 'time' },
      { name: 'end_time', label: t('timetable.ends'), type: 'time' },
      { name: 'is_break', label: t('timetable.isBreak'), type: 'checkbox' },
    ],
  };
  return (
    <ResourcePage<Period>
      title={t('nav.periods')}
      addLabel={t('add.periods')}
      text={t('timetable.periodsText')}
      trail={[t('nav.teachingGroup')]}
      endpoint="/periods/"
      manage="timetable.manage"
      searchable={false}
      create={form}
      edit={form}
      columns={[
        { key: 'name', label: t('field.name'), render: (r) => r.name },
        {
          key: 'time',
          label: t('timetable.time'),
          render: (r) => `${r.start_time.slice(0, 5)} – ${r.end_time.slice(0, 5)}`,
        },
        {
          key: 'break',
          label: t('timetable.isBreak'),
          render: (r) => t(r.is_break ? 'state.yes' : 'state.no'),
        },
      ]}
      rowActions={[
        {
          label: t('action.delete'),
          confirm: t('confirm.delete'),
          danger: true,
          run: (r) => api.delete(`/periods/${r.id}/`),
          done: t('form.deleted'),
        },
      ]}
    />
  );
}
