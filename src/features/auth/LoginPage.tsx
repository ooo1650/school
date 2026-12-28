import { useMutation } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { z } from 'zod';
import { useHouse } from '@/app/house';
import { BookCover } from '@/components/BookCover';
import { Form } from '@/components/Form';
import { Icon } from '@/components/Icon';
import { errorMessage } from '@/components/states';
import { accounts } from '@/demo/accounts';
import { open } from '@/demo/store';
import { requiredEmail } from '@/lib/schema';
import { useSessionContext } from '@/lib/session';

const schema = z.object({
  email: requiredEmail(),
  password: z.string().min(1, 'validation.required'),
});

/** The front door: one exercise book per role. */
export function LoginPage() {
  const { t } = useTranslation();
  const { login } = useSessionContext();
  const enter = useMutation({ mutationFn: (email: string) => login(email, 'demo') });
  useHouse(undefined);
  useEffect(() => {
    document.title = `${t('auth.signIn')} · ${t('app.name')}`;
  }, [t]);
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-6xl flex-col px-4 py-6 sm:px-8 sm:py-10">
      <p className="flex items-center gap-2 font-medium text-brand-800">
        <Icon name="school" />
        {t('app.name')}
      </p>
      <h1 className="mt-10 max-w-2xl font-display text-4xl leading-tight font-bold sm:text-5xl">
        {t('demo.title')}
      </h1>
      <p className="mt-3 max-w-xl text-lg text-slate-700">{t('demo.intro')}</p>
      {enter.isError && (
        <p role="alert" className="mt-4 text-red-700">
          {errorMessage(enter.error, t('state.errorText'))}
        </p>
      )}
      <ul className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-5">
        {accounts.slice(0, 7).map(({ email, role, file }) => (
          <li key={email} data-house={role} className="first:col-span-2">
            <button
              type="button"
              disabled={enter.isPending}
              onPointerEnter={() => void open(file)}
              onClick={() => enter.mutate(email)}
              className="group block w-full rounded-r-2xl rounded-l-md text-left transition-transform duration-150 ease-enter hover:-translate-y-1.5 active:translate-y-0"
            >
              <BookCover className="min-h-44 pt-8 pb-5 pr-2.5 pl-6 [--spine:0.9rem] sm:min-h-52 sm:pr-5 sm:pl-9">
                <span className="block max-w-72 rounded-md bg-white p-1.5 text-slate-900">
                  <span className="block rounded-sm border border-brand-600 px-2 pt-2 pb-3 sm:px-3">
                    <span className="block border-b border-slate-300 font-display text-lg leading-snug font-bold text-brand-800 sm:text-xl">
                      {t(`demo.short.${role}`)}
                    </span>
                    <span className="mt-1.5 block text-sm leading-snug text-slate-700">
                      {t(`demo.book.${role}`)}
                    </span>
                  </span>
                </span>
              </BookCover>
            </button>
          </li>
        ))}
      </ul>
      <details className="mt-10 max-w-md">
        <summary className="inline-flex min-h-11 items-center rounded font-medium text-brand-800 underline">
          {t('demo.byEmail')}
        </summary>
        <div className="mt-3 rounded-xl border border-slate-200 bg-white p-6">
          <Form
            schema={schema}
            defaultValues={{ email: '', password: '' }}
            fields={[
              { name: 'email', label: t('field.email'), type: 'email', autoComplete: 'username' },
              {
                name: 'password',
                label: t('field.password'),
                type: 'password',
                autoComplete: 'current-password',
              },
            ]}
            submitLabel={t('auth.signIn')}
            onSubmit={({ email, password }) => login(email, password)}
          />
          <Link
            to="/forgot-password"
            className="mt-4 inline-block rounded text-brand-700 underline"
          >
            {t('auth.forgot')}
          </Link>
        </div>
      </details>
    </main>
  );
}
