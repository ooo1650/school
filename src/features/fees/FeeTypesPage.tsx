import { useTranslation } from 'react-i18next';
import { ArchivableNames } from '../ArchivableNames';

export default function FeeTypesPage() {
  const { t } = useTranslation();
  return (
    <ArchivableNames
      title={t('nav.feeTypes')}
      addLabel={t('add.feeTypes')}
      text={t('fees.typesText')}
      trail={[t('nav.feesGroup')]}
      endpoint="/fee-types/"
      manage="fees.manage"
    />
  );
}
