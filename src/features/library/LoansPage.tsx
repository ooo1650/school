import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { Badge } from '@/components/Badge';
import { ResourcePage } from '@/components/ResourcePage';
import { api } from '@/lib/api';
import { optionalId, requiredDate, requiredId } from '@/lib/schema';
import { useDates, useSession } from '@/lib/session';
import { amount } from '../fees/model';
import { sources, todayIn } from '../shared';

interface Loan {
  id: number;
  book_title: string;
  borrower: string;
  issued_on: string;
  due_on: string;
  returned_on: string | null;
  is_overdue: boolean;
}

const schema = z
  .object({
    book: requiredId(),
    student: optionalId(),
    staff: optionalId(),
    due_on: requiredDate(),
  })
  .refine((v) => !!v.student !== !!v.staff, {
    path: ['student'],
    message: 'validation.oneBorrower',
  });
const returnSchema = z.object({ fine: z.union([z.literal(''), amount()]) });

/** Two weeks is the usual loan, and can be changed. */
const LOAN_DAYS = 14;

export default function LoansPage() {
  const { t } = useTranslation();
  const dates = useDates();
  const today = todayIn(useSession().school?.timezone);
  const due = new Date(`${today}T00:00Z`);
  due.setUTCDate(due.getUTCDate() + LOAN_DAYS);
  return (
    <ResourcePage<Loan>
      title={t('nav.loans')}
      trail={[t('nav.libraryGroup')]}
      endpoint="/book-loans/"
      manage="library.manage"
      addLabel={t('library.lend')}
      create={{
        schema,
        defaults: { book: '', student: '', staff: '', due_on: due.toISOString().slice(0, 10) },
        fields: [
          {
            name: 'book',
            label: t('library.book'),
            type: 'search',
            source: {
              endpoint: '/books/',
              params: { is_active: true },
              label: (row: { title: string; available: number; copies: number }) =>
                `${row.title} · ${t('library.availableOf', { free: row.available, all: row.copies })}`,
            },
          },
          {
            name: 'student',
            label: t('field.student'),
            type: 'search',
            source: sources.students,
            optional: true,
          },
          {
            name: 'staff',
            label: t('library.orStaff'),
            type: 'search',
            source: sources.staff,
            optional: true,
          },
          { name: 'due_on', label: t('library.due'), type: 'date' },
        ],
      }}
      filters={[
        {
          name: 'state',
          label: t('field.status'),
          options: ['out', 'overdue', 'returned'].map((value) => ({
            value,
            label: t(`library.${value}`),
          })),
        },
      ]}
      columns={[
        {
          key: 'book',
          label: t('library.book'),
          render: (r) => <strong className="font-medium">{r.book_title}</strong>,
        },
        { key: 'borrower', label: t('library.borrower'), render: (r) => r.borrower },
        {
          key: 'issued',
          label: t('library.lent'),
          sort: 'issued_on',
          render: (r) => dates.date(r.issued_on),
        },
        {
          key: 'due',
          label: t('library.due'),
          sort: 'due_on',
          render: (r) => dates.date(r.due_on),
        },
        {
          key: 'state',
          label: t('field.status'),
          render: (r) =>
            r.returned_on ? (
              <Badge>{t('library.returned')}</Badge>
            ) : (
              <Badge tone={r.is_overdue ? 'red' : 'brand'}>
                {t(r.is_overdue ? 'library.overdue' : 'library.out')}
              </Badge>
            ),
        },
      ]}
      rowActions={[
        {
          label: t('library.return'),
          confirm: t('library.returnText'),
          visible: (r) => !r.returned_on,
          form: {
            schema: returnSchema,
            defaults: { fine: '' },
            fields: [
              {
                name: 'fine',
                label: t('library.fine'),
                type: 'number',
                optional: true,
                help: t('library.fineHelp'),
              },
            ],
            toBody: ({ fine }) => ({ fine: fine || null }),
          },
          run: (r, body) => api.post(`/book-loans/${r.id}/return/`, body),
          done: t('library.returnedDone'),
        },
      ]}
    />
  );
}
