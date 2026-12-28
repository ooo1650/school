import { useEffect, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Icon } from './Icon';

interface Props {
  title: string;
  text?: string;
  /** Names between Home and this page. */
  trail?: string[];
  children?: ReactNode;
}

export function PageHeader({ title, text, trail = [], children }: Props) {
  const { t } = useTranslation();
  useEffect(() => {
    document.title = `${title} · ${t('app.name')}`;
  }, [title, t]);
  return (
    <header className="mb-6">
      <nav aria-label={t('nav.breadcrumbs')}>
        <ol className="flex flex-wrap items-center gap-1 text-sm text-slate-600">
          <li>
            <Link to="/" className="rounded hover:underline">
              {t('nav.home')}
            </Link>
          </li>
          {trail.map((name) => (
            <li key={name} className="flex items-center gap-1">
              <Icon name="chevron" className="size-3.5" />
              {name}
            </li>
          ))}
          <li className="flex items-center gap-1" aria-current="page">
            <Icon name="chevron" className="size-3.5" />
            {title}
          </li>
        </ol>
      </nav>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl leading-tight font-bold">{title}</h1>
          {text && <p className="mt-1 text-slate-600">{text}</p>}
        </div>
        {children}
      </div>
    </header>
  );
}
