import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import type { OptionSource } from '@/components/fields';
import { Modal } from '@/components/Modal';
import { ResourcePage, type FormConfig } from '@/components/ResourcePage';
import { api } from '@/lib/api';
import { optionalText, requiredDate, requiredEmail, requiredText } from '@/lib/schema';
import { useDates, useSession } from '@/lib/session';
import { DocumentsPanel } from '../DocumentsPanel';
import { todayIn } from '../shared';

interface Staff {
  id: number;
  staff_no: string;
  full_name: string;
  phone: string;
  department_name: string | null;
  designation_name: string | null;
  join_date: string;
  status: string;
  login_email: string | null;
}

const named = (endpoint: string): OptionSource => ({
  endpoint,
  params: { is_active: true },
  label: (row: { name: string }) => row.name,
});
const optionalId = () => z.string().transform((value) => (value ? Number(value) : null));
const schema = z.object({
  full_name: requiredText(150),
  phone: requiredText(30),
  address: optionalText(300),
  qualification: optionalText(),
  department: optionalId(),
  designation: optionalId(),
  join_date: requiredDate(),
  staff_no: optionalText(30),
});
const loginSchema = z.object({ email: requiredEmail(), role: requiredText() });
const leftSchema = z.object({ leave_date: requiredDate() });
const LOGIN_ROLES = ['teacher', 'accountant', 'librarian', 'school_admin'];

export default function StaffPage() {
  const { t } = useTranslation();
  const dates = useDates();
  const today = todayIn(useSession().school?.timezone);
  const [documentsOf, setDocumentsOf] = useState<Staff | null>(null);
  const form: FormConfig = {
    schema,
    defaults: {
      full_name: '',
      phone: '',
      address: '',
      qualification: '',
      department: '',
      designation: '',
      join_date: today,
      staff_no: '',
    },
    fields: [
      { name: 'full_name', label: t('field.fullName') },
      { name: 'phone', label: t('field.phone'), type: 'tel' },
      {
        name: 'department',
        label: t('staff.department'),
        type: 'select',
        source: named('/departments/'),
        optional: true,
      },
      {
        name: 'designation',
        label: t('staff.designation'),
        type: 'select',
        source: named('/designations/'),
        optional: true,
      },
      { name: 'join_date', label: t('staff.joinDate'), type: 'date' },
      {
        name: 'staff_no',
        label: t('staff.number'),
        optional: true,
        help: t('students.admissionNoHelp'),
      },
      { name: 'qualification', label: t('staff.qualification'), optional: true },
      { name: 'address', label: t('field.address'), optional: true },
    ],
  };
  return (
    <>
      <ResourcePage<Staff>
        title={t('nav.staff')}
        addLabel={t('add.staff')}
        text={t('staff.text')}
        endpoint="/staff/"
        manage="staff.manage"
        create={form}
        edit={form}
        filters={[
          {
            name: 'status',
            label: t('field.status'),
            options: ['active', 'left'].map((value) => ({
              value,
              label: t(`studentStatus.${value}`),
            })),
          },
        ]}
        columns={[
          {
            key: 'name',
            label: t('field.fullName'),
            sort: 'full_name',
            render: (r) => r.full_name,
          },
          { key: 'no', label: t('staff.number'), sort: 'staff_no', render: (r) => r.staff_no },
          {
            key: 'job',
            label: t('staff.designation'),
            render: (r) =>
              [r.designation_name, r.department_name].filter(Boolean).join(', ') || '–',
          },
          { key: 'phone', label: t('field.phone'), render: (r) => r.phone },
          {
            key: 'joined',
            label: t('staff.joinDate'),
            sort: 'join_date',
            render: (r) => dates.date(r.join_date),
          },
          {
            key: 'status',
            label: t('field.status'),
            render: (r) => (
              <Badge tone={r.status === 'active' ? 'green' : 'grey'}>
                {t(`studentStatus.${r.status}`)}
              </Badge>
            ),
          },
          {
            key: 'documents',
            label: t('documents.heading'),
            render: (r) => (
              <Button small variant="ghost" onClick={() => setDocumentsOf(r)}>
                {t('action.view')}
              </Button>
            ),
          },
        ]}
        rowActions={[
          {
            label: t('students.createLogin'),
            confirm: t('staff.loginText'),
            visible: (r) => !r.login_email && r.status === 'active',
            form: {
              schema: loginSchema,
              defaults: { email: '', role: '' },
              fields: [
                { name: 'email', label: t('field.email'), type: 'email' },
                {
                  name: 'role',
                  label: t('field.role'),
                  type: 'select',
                  options: LOGIN_ROLES.map((value) => ({ value, label: t(`role.${value}`) })),
                },
              ],
            },
            run: (r, body) => api.post(`/staff/${r.id}/create-login/`, body),
          },
          {
            label: t('staff.markLeft'),
            confirm: t('staff.markLeftText'),
            visible: (r) => r.status === 'active',
            form: {
              schema: leftSchema,
              defaults: { leave_date: today },
              fields: [{ name: 'leave_date', label: t('staff.leaveDate'), type: 'date' }],
            },
            run: (r, body) => api.post(`/staff/${r.id}/mark-left/`, body),
          },
        ]}
      />
      {documentsOf && (
        <Modal title={documentsOf.full_name} onClose={() => setDocumentsOf(null)}>
          <DocumentsPanel
            endpoint="/staff-documents/"
            owner={{ staff: documentsOf.id }}
            manage="staff.manage"
          />
        </Modal>
      )}
    </>
  );
}
