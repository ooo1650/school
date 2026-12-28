import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { Badge } from '@/components/Badge';
import { ResourcePage, type RowAction } from '@/components/ResourcePage';
import { api } from '@/lib/api';
import { optionalText, requiredDate, requiredInt, requiredText } from '@/lib/schema';
import { useSession } from '@/lib/session';
import { activeFilter, archiveActions } from '../archive';
import { todayIn } from '../shared';

interface Item {
  id: number;
  name: string;
  category: string;
  unit: string;
  reorder_level: number;
  stock: number;
  is_active: boolean;
}

const moveSchema = z.object({
  quantity: requiredInt().refine((n) => n > 0, 'validation.positive'),
  date: requiredDate(),
  party: optionalText(150),
  note: optionalText(200),
});

export default function ItemsPage() {
  const { t } = useTranslation();
  const today = todayIn(useSession().school?.timezone);
  const form = {
    schema: z.object({
      name: requiredText(120),
      category: optionalText(60),
      unit: requiredText(20),
      reorder_level: requiredInt(),
    }),
    defaults: { name: '', category: '', unit: 'pcs', reorder_level: '0' },
    fields: [
      { name: 'name', label: t('field.name') },
      { name: 'category', label: t('accounts.category'), optional: true },
      { name: 'unit', label: t('inventory.unit'), help: t('inventory.unitHelp') },
      {
        name: 'reorder_level',
        label: t('inventory.reorder'),
        type: 'number' as const,
        help: t('inventory.reorderHelp'),
      },
    ],
  };
  const move = (kind: 'in' | 'out'): RowAction<Item> => ({
    label: t(`inventory.${kind}Action`),
    confirm: t(`inventory.${kind}Text`),
    visible: (r) => r.is_active && (kind === 'in' || r.stock > 0),
    form: (r) => ({
      schema: moveSchema,
      defaults: { quantity: '', date: today, party: '', note: '' },
      fields: [
        {
          name: 'quantity',
          label: t('inventory.quantity', { unit: r.unit }),
          type: 'number',
          help: t('inventory.stockNow', { count: r.stock }),
        },
        { name: 'date', label: t('field.date'), type: 'date' },
        {
          name: 'party',
          label: t(kind === 'in' ? 'inventory.supplier' : 'inventory.givenTo'),
          optional: true,
        },
        { name: 'note', label: t('fees.note'), optional: true },
      ],
    }),
    run: (r, body) => api.post('/stock-movements/', { ...(body as object), item: r.id, kind }),
  });
  return (
    <ResourcePage<Item>
      title={t('nav.items')}
      addLabel={t('add.items')}
      trail={[t('nav.inventoryGroup')]}
      endpoint="/inventory-items/"
      manage="inventory.manage"
      create={form}
      edit={form}
      filters={[activeFilter(t)]}
      columns={[
        {
          key: 'name',
          label: t('field.name'),
          sort: 'name',
          render: (r) => (
            <>
              <strong className="font-medium">{r.name}</strong>
              <span className="block text-sm text-slate-600">{r.category}</span>
            </>
          ),
        },
        {
          key: 'stock',
          label: t('inventory.stock'),
          sort: 'stock',
          render: (r) => (
            <span className="tabular-nums">
              {r.stock} {r.unit}
            </span>
          ),
        },
        {
          key: 'state',
          label: t('field.status'),
          render: (r) => {
            if (!r.is_active) return <Badge>{t('status.archived')}</Badge>;
            const low = r.stock <= r.reorder_level;
            return (
              <Badge tone={low ? 'red' : 'green'}>
                {t(low ? 'inventory.low' : 'inventory.enough')}
              </Badge>
            );
          },
        },
      ]}
      rowActions={[move('out'), move('in'), ...archiveActions<Item>(t, '/inventory-items/')]}
    />
  );
}
