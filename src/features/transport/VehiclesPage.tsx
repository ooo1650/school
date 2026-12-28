import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { ResourcePage } from '@/components/ResourcePage';
import { optionalText, requiredInt, requiredText } from '@/lib/schema';
import { activeColumn, activeFilter, archiveActions } from '../archive';

interface Vehicle {
  id: number;
  number: string;
  seats: number;
  driver_name: string;
  driver_phone: string;
  riders: number;
  is_active: boolean;
}

const schema = z.object({
  number: requiredText(30),
  seats: requiredInt(),
  driver_name: requiredText(150),
  driver_phone: requiredText(30),
  helper_name: optionalText(150),
  helper_phone: optionalText(30),
});

export default function VehiclesPage() {
  const { t } = useTranslation();
  const form = {
    schema,
    defaults: {
      number: '',
      seats: '',
      driver_name: '',
      driver_phone: '',
      helper_name: '',
      helper_phone: '',
    },
    fields: [
      { name: 'number', label: t('transport.number'), help: t('transport.numberHelp') },
      { name: 'seats', label: t('transport.seats'), type: 'number' as const },
      { name: 'driver_name', label: t('transport.driver') },
      { name: 'driver_phone', label: t('transport.driverPhone'), type: 'tel' as const },
      { name: 'helper_name', label: t('transport.helper'), optional: true },
      {
        name: 'helper_phone',
        label: t('transport.helperPhone'),
        type: 'tel' as const,
        optional: true,
      },
    ],
  };
  return (
    <ResourcePage<Vehicle>
      title={t('nav.vehicles')}
      addLabel={t('add.vehicles')}
      trail={[t('nav.transportGroup')]}
      endpoint="/vehicles/"
      manage="transport.manage"
      create={form}
      edit={form}
      filters={[activeFilter(t)]}
      columns={[
        { key: 'number', label: t('transport.number'), sort: 'number', render: (r) => r.number },
        {
          key: 'driver',
          label: t('transport.driver'),
          render: (r) => (
            <>
              {r.driver_name}{' '}
              <a href={`tel:${r.driver_phone}`} className="block text-brand-700 underline">
                {r.driver_phone}
              </a>
            </>
          ),
        },
        {
          key: 'seats',
          label: t('transport.seatsTaken'),
          render: (r) => t('transport.takenOf', { taken: r.riders, all: r.seats }),
        },
        activeColumn(t),
      ]}
      rowActions={archiveActions(t, '/vehicles/')}
    />
  );
}
