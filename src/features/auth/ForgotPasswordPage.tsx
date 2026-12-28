import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { z } from 'zod';
import { Form } from '@/components/Form';
import { api } from '@/lib/api';
import { requiredEmail } from '@/lib/schema';
import { AuthCard } from './AuthCard';

const schema = z.object({ email: requiredEmail() });

export function ForgotPasswordPage() {
  const { t } = useTranslation();
  const [sent, setSent] = useState(false);
  return (
    <AuthCard title={t('auth.resetTitle')} text={sent ? undefined : t('auth.resetText')}>
      {sent ? (
        <p role="status">{t('auth.resetSent')}</p>
      ) : (
        <Form
          schema={schema}
          defaultValues={{ email: '' }}
          fields={[
            { name: 'email', label: t('field.email'), type: 'email', autoComplete: 'username' },
          ]}
          submitLabel={t('auth.sendLink')}
          onSubmit={async (values) => {
            await api.post('/auth/password-reset/', values);
            setSent(true);
          }}
        />
      )}
      <p className="mt-6">
        <Link to="/login" className="rounded text-brand-700 underline">
          {t('auth.backToSignIn')}
        </Link>
      </p>
    </AuthCard>
  );
}
