import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import type { Column } from '@/components/DataTable';
import type { FieldDef } from '@/components/fields';
import { ResourcePage } from '@/components/ResourcePage';
import { requiredText } from '@/lib/schema';
import { activeColumn, activeFilter, archiveActions } from './archive';

interface Named {
  id: number;
  name: string;
  is_active: boolean;
  kind?: string;
}

interface Props {
  title: string;
  addLabel: string;
  text?: string;
  trail?: string[];
  endpoint: string;
  manage: string;
  /** One extra choice besides the name. */
  kind?: { field: FieldDef; column: Column<Named> };
}

/** A simple list of names that can be archived, such as departments or fee types. */
export function ArchivableNames({ endpoint, kind, ...page }: Props) {
  const { t } = useTranslation();
  const name = { name: 'name', label: t('field.name') };
  const form = kind
    ? {
        schema: z.object({ name: requiredText(100), kind: requiredText() }),
        defaults: { name: '', kind: '' },
        fields: [name, kind.field],
      }
    : { schema: z.object({ name: requiredText(100) }), defaults: { name: '' }, fields: [name] };
  return (
    <ResourcePage<Named>
      {...page}
      endpoint={endpoint}
      create={form}
      edit={form}
      filters={[activeFilter(t)]}
      columns={[
        { key: 'name', label: t('field.name'), sort: 'name', render: (r) => r.name },
        ...(kind ? [kind.column] : []),
        activeColumn(t),
      ]}
      rowActions={archiveActions(t, endpoint)}
    />
  );
}
