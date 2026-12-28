import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { z } from 'zod';
import { Form } from '@/components/Form';
import { api } from '@/lib/api';
import { AuthCard } from './AuthCard';
import { newPassword, passwordsMatch } from './passwords';

const match = passwordsMatch('password', 'confirm');
const schema = z
  .object({ password: newPassword(), confirm: z.string() })
  .refine(match.check, match.options);

export function SetPasswordPage() {
  const { t } = useTranslation();
  // The secret is after the #, so it never reaches a server log. Read it once, then hide it.
  const [link] = useState(() => {
    const params = new URLSearchParams(window.location.hash.slice(1));
    return { uid: params.get('uid'), token: params.get('token') };
  });
  const [done, setDone] = useState(false);

  if (done) {
    return (
      <AuthCard title={t('auth.passwordSaved')}>
        <Link to="/login" className="rounded text-brand-700 underline">
          {t('auth.signIn')}
        </Link>
      </AuthCard>
    );
  }
  if (!link.uid || !link.token) {
    return (
      <AuthCard title={t('auth.badLinkTitle')} text={t('auth.badLinkText')}>
        <Link to="/forgot-password" className="rounded text-brand-700 underline">
          {t('auth.newLink')}
        </Link>
      </AuthCard>
    );
  }
  return (
    <AuthCard title={t('auth.choosePassword')}>
      <Form
        schema={schema}
        defaultValues={{ password: '', confirm: '' }}
        fields={[
          {
            name: 'password',
            label: t('field.newPassword'),
            type: 'password',
            autoComplete: 'new-password',
            help: t('auth.passwordHelp'),
          },
          {
            name: 'confirm',
            label: t('field.confirmPassword'),
            type: 'password',
            autoComplete: 'new-password',
          },
        ]}
        submitLabel={t('auth.savePassword')}
        onSubmit={async ({ password }) => {
          await api.post('/auth/set-password/', { ...link, password });
          window.history.replaceState(window.history.state, '', window.location.pathname);
          setDone(true);
        }}
      />
    </AuthCard>
  );
}
