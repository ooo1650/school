import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { Badge } from '@/components/Badge';
import { FormButton } from '@/components/FormButton';
import { ResourcePage } from '@/components/ResourcePage';
import { download } from '@/lib/api';
import { requiredId, requiredText } from '@/lib/schema';
import { useDates } from '@/lib/session';
import { sources } from '../shared';

interface Certificate {
  id: number;
  number: string;
  student_name: string;
  kind: string;
  issue_date: string;
}

const KINDS = ['study', 'character', 'transfer'];

export default function CertificatesPage() {
  const { t } = useTranslation();
  const dates = useDates();
  const kinds = KINDS.map((value) => ({ value, label: t(`certificates.${value}`) }));
  return (
    <ResourcePage<Certificate>
      title={t('nav.certificates')}
      text={t('certificates.text')}
      trail={[t('nav.studentsGroup')]}
      endpoint="/certificates/"
      manage="certificates.manage"
      addLabel={t('certificates.issue')}
      headerActions={
        <FormButton
          size="normal"
          label={t('certificates.idCards')}
          text={t('certificates.idCardsText')}
          submitLabel={t('certificates.download')}
          done={t('certificates.ready')}
          form={{
            schema: z.object({ section: requiredId() }),
            defaults: { section: '' },
            fields: [
              {
                name: 'section',
                label: t('field.section'),
                type: 'select',
                source: sources.sections,
              },
            ],
          }}
          onSubmit={(body) => download('/id-cards/', body as { section: number })}
        />
      }
      create={{
        schema: z.object({
          student: requiredId(),
          kind: requiredText(),
          conduct: requiredText(60),
        }),
        defaults: { student: '', kind: 'study', conduct: 'good' },
        fields: [
          {
            name: 'student',
            label: t('field.student'),
            type: 'search',
            source: sources.anyStudents,
          },
          { name: 'kind', label: t('certificates.kind'), type: 'select', options: kinds },
          {
            name: 'conduct',
            label: t('certificates.conduct'),
            help: t('certificates.conductHelp'),
          },
        ],
      }}
      filters={[{ name: 'kind', label: t('certificates.kind'), options: kinds }]}
      columns={[
        { key: 'number', label: t('certificates.number'), render: (r) => r.number },
        {
          key: 'student',
          label: t('field.student'),
          render: (r) => <strong className="font-medium">{r.student_name}</strong>,
        },
        {
          key: 'kind',
          label: t('certificates.kind'),
          render: (r) => <Badge tone="brand">{t(`certificates.${r.kind}`)}</Badge>,
        },
        {
          key: 'date',
          label: t('fees.issueDate'),
          sort: 'issue_date',
          render: (r) => dates.date(r.issue_date),
        },
      ]}
      viewActions={[{ label: t('action.pdf'), run: (r) => download(`/certificates/${r.id}/pdf/`) }]}
    />
  );
}
