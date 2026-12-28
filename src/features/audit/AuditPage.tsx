import { useTranslation } from 'react-i18next';
import { ResourcePage } from '@/components/ResourcePage';
import { useDates } from '@/lib/session';
import { actionLabel, type AuditEntry } from './actions';

const show = (value: unknown) =>
  value === null || value === undefined || value === ''
    ? '–'
    : Array.isArray(value)
      ? value.join(', ')
      : String(value);

function Changes({ before, after }: AuditEntry) {
  const names = Object.keys({ ...before, ...after });
  if (!names.length) return '–';
  return (
    <ul className="text-sm">
      {names.map((name) => (
        <li key={name} className="break-words">
          <span className="font-medium">{name.replaceAll('_', ' ')}:</span>{' '}
          {before && `${show(before[name])} → `}
          {show(after?.[name])}
        </li>
      ))}
    </ul>
  );
}

export function AuditPage() {
  const { t } = useTranslation();
  const dates = useDates();
  return (
    <ResourcePage<AuditEntry>
      title={t('nav.audit')}
      text={t('audit.text')}
      endpoint="/audit-logs/"
      columns={[
        {
          key: 'when',
          label: t('audit.when'),
          sort: 'created_at',
          render: (r) => dates.dateTime(r.created_at),
        },
        { key: 'who', label: t('audit.who'), render: (r) => r.actor_name ?? t('audit.system') },
        { key: 'action', label: t('audit.action'), render: (r) => actionLabel(t, r.action) },
        { key: 'record', label: t('audit.record'), render: (r) => r.object_label },
        { key: 'changes', label: t('audit.changes'), render: (r) => <Changes {...r} /> },
      ]}
    />
  );
}
