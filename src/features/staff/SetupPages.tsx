import { useTranslation } from 'react-i18next';
import { ArchivableNames } from '../ArchivableNames';

export function DepartmentsPage() {
  const { t } = useTranslation();
  return (
    <ArchivableNames
      title={t('nav.departments')}
      addLabel={t('add.departments')}
      trail={[t('nav.staff')]}
      endpoint="/departments/"
      manage="staff.manage"
    />
  );
}

export function DesignationsPage() {
  const { t } = useTranslation();
  return (
    <ArchivableNames
      title={t('nav.designations')}
      addLabel={t('add.designations')}
      trail={[t('nav.staff')]}
      endpoint="/designations/"
      manage="staff.manage"
    />
  );
}
