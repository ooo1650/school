import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { Form } from '@/components/Form';
import { ImageUpload } from '@/components/ImageUpload';
import { PageHeader } from '@/components/PageHeader';
import { useToast } from '@/components/Toast';
import { newPassword, passwordsMatch } from '@/features/auth/passwords';
import { api, setAccessToken } from '@/lib/api';
import { optionalText, requiredText } from '@/lib/schema';
import { SESSION_KEY, useSession, type Session } from '@/lib/session';

const profileSchema = z.object({ full_name: requiredText(150), phone: optionalText(30) });
const match = passwordsMatch('new_password', 'confirm');
const passwordSchema = z
  .object({
    current_password: z.string().min(1, 'validation.required'),
    new_password: newPassword(),
    confirm: z.string(),
  })
  .refine(match.check, match.options);

export function ProfilePage() {
  const { t } = useTranslation();
  const session = useSession();
  const client = useQueryClient();
  const toast = useToast();
  const { user } = session;

  const save = async (body: unknown) => {
    const updated = await api.patch<Session['user']>('/auth/profile/', body);
    client.setQueryData<Session>(SESSION_KEY, { ...session, user: updated });
    toast(t('form.saved'));
  };
  const savePhoto = (file: File | null) => {
    if (!file) return save({ photo: null });
    const body = new FormData();
    body.set('photo', file);
    return save(body);
  };

  return (
    <>
      <PageHeader title={t('profile.title')} text={user.email} />
      <div className="grid max-w-5xl items-start gap-6 lg:grid-cols-2">
        <section className="flex flex-col gap-6 rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-lg font-semibold">{t('profile.details')}</h2>
          <ImageUpload
            label={t('profile.photo')}
            name="photo"
            url={user.photo}
            onChange={savePhoto}
          />
          <Form
            schema={profileSchema}
            defaultValues={{ full_name: user.full_name, phone: user.phone }}
            fields={[
              { name: 'full_name', label: t('field.fullName'), autoComplete: 'name' },
              {
                name: 'phone',
                label: t('field.phone'),
                type: 'tel',
                autoComplete: 'tel',
                optional: true,
              },
            ]}
            submitLabel={t('action.save')}
            onSubmit={save}
          />
        </section>
        <section className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-lg font-semibold">{t('profile.changePassword')}</h2>
          <p className="text-slate-600">{t('profile.changePasswordText')}</p>
          <Form
            schema={passwordSchema}
            defaultValues={{ current_password: '', new_password: '', confirm: '' }}
            resetOnSuccess
            fields={[
              {
                name: 'current_password',
                label: t('field.currentPassword'),
                type: 'password',
                autoComplete: 'current-password',
              },
              {
                name: 'new_password',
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
            submitLabel={t('profile.changePassword')}
            onSubmit={async ({ current_password, new_password }) => {
              const { access } = await api.post<{ access: string }>('/auth/change-password/', {
                current_password,
                new_password,
              });
              setAccessToken(access);
              toast(t('profile.passwordChanged'));
            }}
          />
        </section>
      </div>
    </>
  );
}
