import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { Badge } from '@/components/Badge';
import { ResourcePage, type FormConfig } from '@/components/ResourcePage';
import { api } from '@/lib/api';
import { optionalText, requiredEmail, requiredText } from '@/lib/schema';
import { useDates, useSession } from '@/lib/session';

interface User {
  id: number;
  email: string;
  full_name: string;
  phone: string;
  roles: string[];
  is_active: boolean;
  has_set_password: boolean;
  last_login: string | null;
}

const ROLES = ['school_admin', 'teacher', 'accountant', 'librarian', 'student', 'parent'];

const schema = z.object({
  full_name: requiredText(150),
  email: requiredEmail(),
  phone: optionalText(30),
  roles: z.array(z.string()).min(1, 'validation.role'),
});

export function UsersPage() {
  const { t } = useTranslation();
  const dates = useDates();
  const me = useSession().user.id;
  const roleOptions = ROLES.map((value) => ({ value, label: t(`role.${value}`) }));
  const form: FormConfig = {
    schema,
    defaults: { full_name: '', email: '', phone: '', roles: [] },
    fields: [
      { name: 'full_name', label: t('field.fullName') },
      { name: 'email', label: t('field.email'), type: 'email', help: t('users.emailHelp') },
      { name: 'phone', label: t('field.phone'), type: 'tel', optional: true },
      { name: 'roles', label: t('field.roles'), type: 'checklist', options: roleOptions },
    ],
  };
  return (
    <ResourcePage<User>
      title={t('nav.users')}
      addLabel={t('add.users')}
      text={t('users.text')}
      endpoint="/users/"
      manage="accounts.manage_users"
      create={form}
      edit={form}
      filters={[
        { name: 'role', label: t('field.role'), options: roleOptions },
        {
          name: 'is_active',
          label: t('field.status'),
          options: [
            { value: 'true', label: t('status.active') },
            { value: 'false', label: t('status.inactive') },
          ],
        },
      ]}
      columns={[
        { key: 'name', label: t('field.fullName'), sort: 'full_name', render: (r) => r.full_name },
        { key: 'email', label: t('field.email'), sort: 'email', render: (r) => r.email },
        {
          key: 'roles',
          label: t('field.roles'),
          render: (r) => r.roles.map((role) => t(`role.${role}`)).join(', '),
        },
        {
          key: 'status',
          label: t('field.status'),
          render: (r) =>
            !r.is_active ? (
              <Badge>{t('status.inactive')}</Badge>
            ) : r.has_set_password ? (
              <Badge tone="green">{t('status.active')}</Badge>
            ) : (
              <Badge tone="brand">{t('status.invited')}</Badge>
            ),
        },
        {
          key: 'login',
          label: t('field.lastLogin'),
          sort: 'last_login',
          render: (r) => dates.dateTime(r.last_login),
        },
      ]}
      rowActions={[
        {
          label: t('users.sendLink'),
          confirm: t('users.sendLinkConfirm'),
          visible: (r) => r.is_active,
          run: (r) => api.post(`/users/${r.id}/send-password-link/`),
          done: t('users.linkSent'),
        },
        {
          label: t('action.deactivate'),
          confirm: t('users.deactivateConfirm'),
          danger: true,
          visible: (r) => r.is_active && r.id !== me,
          run: (r) => api.post(`/users/${r.id}/deactivate/`),
        },
        {
          label: t('action.activate'),
          confirm: t('users.activateConfirm'),
          visible: (r) => !r.is_active,
          run: (r) => api.post(`/users/${r.id}/activate/`),
        },
      ]}
    />
  );
}
