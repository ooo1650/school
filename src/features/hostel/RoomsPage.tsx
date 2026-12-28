import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { ResourcePage } from '@/components/ResourcePage';
import { requiredDecimal, requiredInt, requiredText } from '@/lib/schema';
import { useMoney } from '@/lib/session';
import { activeColumn, activeFilter, archiveActions } from '../archive';

export interface Room {
  id: number;
  building: string;
  number: string;
  beds: number;
  monthly_fee: string;
  occupied: number;
  is_active: boolean;
}

const schema = z.object({
  building: requiredText(60),
  number: requiredText(20),
  beds: requiredInt(),
  monthly_fee: requiredDecimal(),
});

export default function RoomsPage() {
  const { t } = useTranslation();
  const money = useMoney();
  const form = {
    schema,
    defaults: { building: '', number: '', beds: '', monthly_fee: '' },
    fields: [
      { name: 'building', label: t('hostel.building') },
      { name: 'number', label: t('hostel.room') },
      { name: 'beds', label: t('hostel.beds'), type: 'number' as const },
      {
        name: 'monthly_fee',
        label: t('transport.fee'),
        type: 'number' as const,
        help: t('transport.feeHelp'),
      },
    ],
  };
  return (
    <ResourcePage<Room>
      title={t('nav.rooms')}
      addLabel={t('add.rooms')}
      trail={[t('nav.hostelGroup')]}
      endpoint="/hostel-rooms/"
      manage="hostel.manage"
      create={form}
      edit={form}
      filters={[activeFilter(t)]}
      columns={[
        {
          key: 'room',
          label: t('hostel.room'),
          sort: 'building',
          render: (r) => `${r.building} ${r.number}`,
        },
        {
          key: 'beds',
          label: t('hostel.bedsTaken'),
          render: (r) => t('transport.takenOf', { taken: r.occupied, all: r.beds }),
        },
        {
          key: 'fee',
          numeric: true,
          label: t('transport.fee'),
          render: (r) => money(r.monthly_fee),
        },
        activeColumn(t),
      ]}
      rowActions={archiveActions(t, '/hostel-rooms/')}
    />
  );
}
