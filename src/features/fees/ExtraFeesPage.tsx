import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { ResourcePage } from '@/components/ResourcePage';
import { api } from '@/lib/api';
import { useMoney } from '@/lib/session';
import { sources } from '../shared';
import { extraFeeForm } from './model';

interface ExtraFee {
  id: number;
  student: number;
  student_name: string;
  academic_year_name: string;
  fee_type_name: string;
  amount: string;
  frequency: string;
}

export default function ExtraFeesPage() {
  const { t } = useTranslation();
  const money = useMoney();
  return (
    <ResourcePage<ExtraFee>
      title={t('nav.extraFees')}
      text={t('fees.extraText')}
      trail={[t('nav.feesGroup')]}
      endpoint="/student-fees/"
      manage="fees.manage"
      edit={extraFeeForm(t)}
      filters={[
        { name: 'academic_year', label: t('field.year'), source: sources.years },
        { name: 'fee_type', label: t('fees.type'), source: sources.feeTypes },
      ]}
      columns={[
        {
          key: 'student',
          label: t('field.student'),
          sort: 'student__full_name',
          render: (r) => (
            <Link to={`/students/${r.student}`} className="text-brand-700 underline">
              {r.student_name}
            </Link>
          ),
        },
        { key: 'type', label: t('fees.type'), render: (r) => r.fee_type_name },
        {
          key: 'amount',
          numeric: true,
          label: t('fees.amount'),
          sort: 'amount',
          render: (r) => money(r.amount),
        },
        {
          key: 'frequency',
          label: t('fees.frequency'),
          render: (r) => t(`frequency.${r.frequency}`),
        },
        { key: 'year', label: t('field.year'), render: (r) => r.academic_year_name },
      ]}
      rowActions={[
        {
          label: t('action.delete'),
          confirm: t('fees.deleteText'),
          danger: true,
          run: (r) => api.delete(`/student-fees/${r.id}/`),
          done: t('form.deleted'),
        },
      ]}
    />
  );
}
