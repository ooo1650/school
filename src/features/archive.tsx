import type { TFunction } from 'i18next';
import { Badge } from '@/components/Badge';
import type { Column } from '@/components/DataTable';
import type { FilterDef } from '@/components/FilterBar';
import type { RowAction } from '@/components/ResourcePage';
import { api } from '@/lib/api';

interface Archivable {
  id: number;
  is_active: boolean;
}

/** The column, filter and row actions every archivable record shares. */
export const activeColumn = <T extends Archivable>(t: TFunction): Column<T> => ({
  key: 'status',
  label: t('field.status'),
  render: (r) => (
    <Badge tone={r.is_active ? 'green' : 'grey'}>
      {t(r.is_active ? 'status.active' : 'status.archived')}
    </Badge>
  ),
});

export const activeFilter = (t: TFunction): FilterDef => ({
  name: 'is_active',
  label: t('field.status'),
  options: [
    { value: 'true', label: t('status.active') },
    { value: 'false', label: t('status.archived') },
  ],
});

export const archiveActions = <T extends Archivable>(
  t: TFunction,
  endpoint: string,
): RowAction<T>[] => [
  {
    label: t('action.archive'),
    confirm: t('confirm.archive'),
    danger: true,
    visible: (r) => r.is_active,
    run: (r) => api.post(`${endpoint}${r.id}/archive/`),
  },
  {
    label: t('action.restore'),
    confirm: t('confirm.restore'),
    visible: (r) => !r.is_active,
    run: (r) => api.post(`${endpoint}${r.id}/restore/`),
  },
];
