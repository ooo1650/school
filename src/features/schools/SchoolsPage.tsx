import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { z } from 'zod';
import { Badge } from '@/components/Badge';
import { ResourcePage } from '@/components/ResourcePage';
import { api } from '@/lib/api';
import { requiredEmail, requiredText } from '@/lib/schema';
import { useDates, useSessionContext } from '@/lib/session';

interface School {
  id: number;
  name: string;
  code: string;
  is_active: boolean;
  created_at: string;
}

const editSchema = z.object({ name: requiredText() });
const createSchema = z.object({
  name: requiredText(),
  code: requiredText(20).regex(/^[a-z0-9-]+$/, 'validation.code'),
  admin_name: requiredText(150),
  admin_email: requiredEmail(),
});

export function SchoolsPage() {
  const { t } = useTranslation();
  const dates = useDates();
  const navigate = useNavigate();
  const { openSchool } = useSessionContext();
  const nameField = { name: 'name', label: t('schools.name') };
  return (
    <ResourcePage<School>
      title={t('nav.schools')}
      addLabel={t('add.schools')}
      text={t('schools.text')}
      endpoint="/platform/schools/"
      manage="schools.manage_platform"
      create={{
        schema: createSchema,
        defaults: { name: '', code: '', admin_name: '', admin_email: '' },
        fields: [
          nameField,
          { name: 'code', label: t('schools.code'), help: t('schools.codeHelp') },
          { name: 'admin_name', label: t('schools.adminName') },
          {
            name: 'admin_email',
            label: t('schools.adminEmail'),
            type: 'email',
            help: t('users.emailHelp'),
          },
        ],
      }}
      edit={{ schema: editSchema, defaults: { name: '' }, fields: [nameField] }}
      filters={[
        {
          name: 'is_active',
          label: t('field.status'),
          options: [
            { value: 'true', label: t('status.active') },
            { value: 'false', label: t('status.suspended') },
          ],
        },
      ]}
      columns={[
        { key: 'name', label: t('schools.name'), sort: 'name', render: (r) => r.name },
        { key: 'code', label: t('schools.code'), sort: 'code', render: (r) => r.code },
        {
          key: 'status',
          label: t('field.status'),
          render: (r) => (
            <Badge tone={r.is_active ? 'green' : 'grey'}>
              {t(r.is_active ? 'status.active' : 'status.suspended')}
            </Badge>
          ),
        },
        {
          key: 'created',
          label: t('field.created'),
          sort: 'created_at',
          render: (r) => dates.date(r.created_at),
        },
      ]}
      rowActions={[
        {
          label: t('schools.open'),
          confirm: t('schools.openConfirm'),
          run: async (r) => {
            await openSchool(r.id);
            await navigate('/');
          },
          done: t('schools.opened'),
        },
        {
          label: t('schools.suspend'),
          confirm: t('schools.suspendConfirm'),
          danger: true,
          visible: (r) => r.is_active,
          run: (r) => api.post(`/platform/schools/${r.id}/suspend/`),
        },
        {
          label: t('action.activate'),
          confirm: t('schools.activateConfirm'),
          visible: (r) => !r.is_active,
          run: (r) => api.post(`/platform/schools/${r.id}/activate/`),
        },
      ]}
    />
  );
}
