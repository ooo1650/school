import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { Badge } from '@/components/Badge';
import { ResourcePage } from '@/components/ResourcePage';
import { optionalText, requiredInt, requiredText } from '@/lib/schema';
import { activeFilter, archiveActions } from '../archive';

interface Book {
  id: number;
  title: string;
  author: string;
  category: string;
  shelf: string;
  copies: number;
  available: number;
  is_active: boolean;
}

const schema = z.object({
  title: requiredText(200),
  author: optionalText(150),
  category: optionalText(60),
  isbn: optionalText(20),
  shelf: optionalText(30),
  copies: requiredInt(),
});

export default function BooksPage() {
  const { t } = useTranslation();
  const form = {
    schema,
    defaults: { title: '', author: '', category: '', isbn: '', shelf: '', copies: '1' },
    fields: [
      { name: 'title', label: t('library.title') },
      { name: 'author', label: t('library.author'), optional: true },
      { name: 'category', label: t('accounts.category'), optional: true },
      { name: 'isbn', label: 'ISBN', optional: true },
      { name: 'shelf', label: t('library.shelf'), optional: true },
      { name: 'copies', label: t('library.copies'), type: 'number' as const },
    ],
  };
  return (
    <ResourcePage<Book>
      title={t('nav.books')}
      trail={[t('nav.libraryGroup')]}
      endpoint="/books/"
      manage="library.manage"
      addLabel={t('library.add')}
      create={form}
      edit={form}
      filters={[activeFilter(t)]}
      columns={[
        {
          key: 'title',
          label: t('library.title'),
          sort: 'title',
          render: (r) => (
            <>
              <strong className="font-medium">{r.title}</strong>
              <span className="block text-sm text-slate-600">{r.author}</span>
            </>
          ),
        },
        { key: 'category', label: t('accounts.category'), render: (r) => r.category || '–' },
        { key: 'shelf', label: t('library.shelf'), sort: 'shelf', render: (r) => r.shelf || '–' },
        {
          key: 'available',
          label: t('library.available'),
          render: (r) => (
            <Badge tone={r.is_active && r.available > 0 ? 'green' : 'grey'}>
              {r.is_active
                ? t('library.availableOf', { free: r.available, all: r.copies })
                : t('status.archived')}
            </Badge>
          ),
        },
      ]}
      rowActions={archiveActions(t, '/books/')}
    />
  );
}
