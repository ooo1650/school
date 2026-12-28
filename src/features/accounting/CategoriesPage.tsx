import { useTranslation } from 'react-i18next';
import { ArchivableNames } from '../ArchivableNames';

export default function CategoriesPage() {
  const { t } = useTranslation();
  return (
    <ArchivableNames
      title={t('nav.accountCategories')}
      addLabel={t('add.accountCategories')}
      text={t('accounts.categoriesText')}
      trail={[t('nav.accountsGroup')]}
      endpoint="/account-categories/"
      manage="accounting.manage"
      kind={{
        field: {
          name: 'kind',
          label: t('accounts.kind'),
          type: 'select',
          options: ['income', 'expense'].map((value) => ({ value, label: t(`accounts.${value}`) })),
        },
        column: { key: 'kind', label: t('accounts.kind'), render: (r) => t(`accounts.${r.kind}`) },
      }}
    />
  );
}
