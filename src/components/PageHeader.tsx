import { useEffect, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Icon } from './Icon';
import { useSetPageTitle } from './pageTitle';

interface Props {
  title: string;
  text?: string;
  /** Names between Home and this page. */
  trail?: string[];
  /** The page's main button. It floats within thumb's reach on phones. */
  action?: ReactNode;
  children?: ReactNode;
}

export function PageHeader({ title, text, trail = [], action, children }: Props) {
  const { t } = useTranslation();
  useSetPageTitle(title);
  useEffect(() => {
    document.title = `${title} · ${t('app.name')}`;
  }, [title, t]);
  return (
    // With nothing but a title there is nothing here on phones, so a full-width list starts at the bar.
    <header className={`lg:mb-6 ${text || children ? '' : 'max-lg:[&:has(+.bleed)]:-mt-4'}`}>
      <nav aria-label={t('nav.breadcrumbs')} className="hidden lg:block">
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
      <div className="lg:mt-2 lg:flex lg:flex-wrap lg:items-center lg:justify-between lg:gap-3">
        <div>
          {/* Phones show the title in the bar at the top. */}
          <h1 className="font-display text-3xl leading-tight font-bold max-lg:sr-only">{title}</h1>
          {text && <p className="text-slate-600 max-lg:mb-4 max-lg:text-sm lg:mt-1">{text}</p>}
        </div>
        <div className="lg:flex lg:flex-wrap lg:gap-2">
          {children && <div className="max-lg:mb-4">{children}</div>}
          {action}
        </div>
      </div>
    </header>
  );
}
