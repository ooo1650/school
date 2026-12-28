import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { ResourcePage } from '@/components/ResourcePage';
import { requiredDecimal, requiredId, requiredText } from '@/lib/schema';
import { useMoney } from '@/lib/session';
import { activeColumn, activeFilter, archiveActions } from '../archive';

export interface Stop {
  id: number;
  vehicle_number: string;
  name: string;
  pickup_time: string;
  drop_time: string;
  monthly_fee: string;
  is_active: boolean;
}

const vehicles = {
  endpoint: '/vehicles/',
  params: { is_active: true },
  label: (row: { number: string }) => row.number,
};
const schema = z.object({
  vehicle: requiredId(),
  name: requiredText(100),
  pickup_time: requiredText(),
  drop_time: requiredText(),
  monthly_fee: requiredDecimal(),
});

export default function StopsPage() {
  const { t } = useTranslation();
  const money = useMoney();
  const form = {
    schema,
    defaults: { vehicle: '', name: '', pickup_time: '', drop_time: '', monthly_fee: '' },
    fields: [
      {
        name: 'vehicle',
        label: t('transport.vehicle'),
        type: 'select' as const,
        source: vehicles,
      },
      { name: 'name', label: t('transport.stop') },
      { name: 'pickup_time', label: t('transport.pickup'), type: 'time' as const },
      { name: 'drop_time', label: t('transport.drop'), type: 'time' as const },
      {
        name: 'monthly_fee',
        label: t('transport.fee'),
        type: 'number' as const,
        help: t('transport.feeHelp'),
      },
    ],
  };
  return (
    <ResourcePage<Stop>
      title={t('nav.stops')}
      addLabel={t('add.stops')}
      trail={[t('nav.transportGroup')]}
      endpoint="/bus-stops/"
      manage="transport.manage"
      create={form}
      edit={form}
      filters={[
        { name: 'vehicle', label: t('transport.vehicle'), source: vehicles },
        activeFilter(t),
      ]}
      columns={[
        { key: 'name', label: t('transport.stop'), sort: 'name', render: (r) => r.name },
        { key: 'vehicle', label: t('transport.vehicle'), render: (r) => r.vehicle_number },
        {
          key: 'pickup',
          label: t('transport.pickup'),
          sort: 'pickup_time',
          render: (r) => r.pickup_time.slice(0, 5),
        },
        { key: 'drop', label: t('transport.drop'), render: (r) => r.drop_time.slice(0, 5) },
        {
          key: 'fee',
          numeric: true,
          label: t('transport.fee'),
          render: (r) => money(r.monthly_fee),
        },
        activeColumn(t),
      ]}
      rowActions={archiveActions(t, '/bus-stops/')}
    />
  );
}
