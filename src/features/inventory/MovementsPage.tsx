import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/Badge';
import { ResourcePage } from '@/components/ResourcePage';
import { useDates } from '@/lib/session';

interface Movement {
  id: number;
  item_name: string;
  unit: string;
  kind: 'in' | 'out';
  quantity: number;
  date: string;
  party: string;
  note: string;
  recorded_by: string | null;
}

export default function MovementsPage() {
  const { t } = useTranslation();
  const dates = useDates();
  return (
    <ResourcePage<Movement>
      title={t('nav.movements')}
      text={t('inventory.movementsText')}
      trail={[t('nav.inventoryGroup')]}
      endpoint="/stock-movements/"
      filters={[
        {
          name: 'kind',
          label: t('inventory.direction'),
          options: ['in', 'out'].map((value) => ({ value, label: t(`inventory.${value}`) })),
        },
      ]}
      columns={[
        { key: 'date', label: t('field.date'), sort: 'date', render: (r) => dates.date(r.date) },
        { key: 'item', label: t('inventory.item'), render: (r) => r.item_name },
        {
          key: 'quantity',
          label: t('inventory.direction'),
          render: (r) => (
            <Badge tone={r.kind === 'in' ? 'green' : 'amber'}>
              {t(`inventory.${r.kind}`)} {r.quantity} {r.unit}
            </Badge>
          ),
        },
        {
          key: 'party',
          label: t('inventory.party'),
          render: (r) => [r.party, r.note].filter(Boolean).join(' · ') || '–',
        },
        { key: 'by', label: t('audit.who'), render: (r) => r.recorded_by ?? '–' },
      ]}
    />
  );
}
