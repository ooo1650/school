import { useEffect, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '@/components/Icon';

export function AuthCard({
  title,
  text,
  children,
}: {
  title: string;
  text?: string;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  useEffect(() => {
    document.title = `${title} · ${t('app.name')}`;
  }, [title, t]);
  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <p className="flex items-center gap-2 font-medium text-brand-700">
          <Icon name="school" />
          {t('app.name')}
        </p>
        <h1 className="mt-4 font-display text-3xl font-bold">{title}</h1>
        {text && <p className="mt-1 text-slate-600">{text}</p>}
        <div className="mt-6">{children}</div>
      </div>
    </main>
  );
}
