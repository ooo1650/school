import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { Form } from '@/components/Form';
import { ImageUpload } from '@/components/ImageUpload';
import { PageHeader } from '@/components/PageHeader';
import { errorMessage, ErrorState, LoadingState } from '@/components/states';
import { useToast } from '@/components/Toast';
import { api } from '@/lib/api';
import { optionalEmail, optionalText, requiredText } from '@/lib/schema';
import { SESSION_KEY } from '@/lib/session';

interface Settings {
  name: string;
  logo: string | null;
  address: string;
  phone: string;
  email: string;
  currency: string;
  timezone: string;
  date_display: string;
  weekly_days_off: number[];
  sms_absence_alerts: boolean;
}

interface ModuleState {
  code: string;
  name: string;
  is_enabled: boolean;
}

const schema = z.object({
  name: requiredText(),
  address: optionalText(300),
  phone: optionalText(30),
  email: optionalEmail(),
  currency: z
    .string()
    .trim()
    .regex(/^[A-Z]{3}$/, 'validation.currency'),
  timezone: requiredText(60),
  date_display: requiredText(2),
  weekly_days_off: z
    .array(z.string())
    .max(6, 'validation.daysOff')
    .transform((days) => days.map(Number)),
  sms_absence_alerts: z.boolean(),
});

const PATH = '/school/settings/';

function ModuleSwitches() {
  const { t } = useTranslation();
  const client = useQueryClient();
  const toast = useToast();
  const query = useQuery({
    queryKey: ['modules'],
    queryFn: () => api.get<ModuleState[]>('/school/modules/'),
  });
  const mutation = useMutation({
    mutationFn: (module: ModuleState) =>
      api.patch<ModuleState[]>(`/school/modules/${module.code}/`, {
        is_enabled: !module.is_enabled,
      }),
    onSuccess: async (modules) => {
      client.setQueryData(['modules'], modules);
      await client.invalidateQueries({ queryKey: SESSION_KEY });
      toast(t('form.saved'));
    },
  });
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  // Nothing to switch until an optional module is installed.
  if (!query.data?.length) return null;
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5">
      <h2 className="text-lg font-semibold">{t('settings.modules')}</h2>
      <p className="mt-1 text-slate-600">{t('settings.modulesText')}</p>
      {mutation.isError && (
        <p role="alert" className="mt-2 text-red-700">
          {errorMessage(mutation.error, t('state.errorText'))}
        </p>
      )}
      <ul className="mt-2">
        {query.data.map((module) => (
          <li key={module.code}>
            <label className="flex min-h-11 items-center gap-3">
              <input
                type="checkbox"
                role="switch"
                checked={module.is_enabled}
                disabled={mutation.isPending}
                onChange={() => mutation.mutate(module)}
                className="size-5 accent-brand-700"
              />
              {module.name}
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function SettingsPage() {
  const { t } = useTranslation();
  const client = useQueryClient();
  const toast = useToast();
  const query = useQuery({ queryKey: ['settings'], queryFn: () => api.get<Settings>(PATH) });

  const save = async (body: unknown) => {
    client.setQueryData(['settings'], await api.patch<Settings>(PATH, body));
    // The name, logo and date display are also part of the session.
    client.setQueryData(SESSION_KEY, await api.get('/auth/session/'));
    toast(t('form.saved'));
  };
  const saveLogo = (file: File | null) => {
    if (!file) return save({ logo: null });
    const body = new FormData();
    body.set('logo', file);
    return save(body);
  };

  if (query.isPending) return <LoadingState />;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  const { logo, weekly_days_off, ...rest } = query.data;
  const zones = [
    ...new Set([rest.timezone, 'Asia/Kathmandu', ...Intl.supportedValuesOf('timeZone')]),
  ];

  return (
    <>
      <PageHeader title={t('nav.settings')} />
      <div className="flex max-w-3xl flex-col gap-6">
        <section className="flex flex-col gap-6 rounded-xl border border-slate-200 bg-white p-5">
          <ImageUpload label={t('settings.logo')} name="logo" url={logo} onChange={saveLogo} />
          <Form
            schema={schema}
            defaultValues={{ ...rest, weekly_days_off: weekly_days_off.map(String) }}
            fields={[
              { name: 'name', label: t('schools.name') },
              { name: 'address', label: t('field.address'), optional: true },
              { name: 'phone', label: t('field.phone'), type: 'tel', optional: true },
              { name: 'email', label: t('field.email'), type: 'email', optional: true },
              { name: 'currency', label: t('settings.currency'), help: t('settings.currencyHelp') },
              {
                name: 'timezone',
                label: t('settings.timezone'),
                type: 'select',
                options: zones.map((zone) => ({ value: zone, label: zone })),
              },
              {
                name: 'date_display',
                label: t('settings.dates'),
                type: 'select',
                options: [
                  { value: 'AD', label: t('settings.ad') },
                  { value: 'BS', label: t('settings.bs') },
                ],
              },
              {
                name: 'weekly_days_off',
                label: t('settings.daysOff'),
                type: 'checklist',
                options: [7, 1, 2, 3, 4, 5, 6].map((day) => ({
                  value: String(day),
                  label: t(`weekday.${day}`),
                })),
              },
              {
                name: 'sms_absence_alerts',
                label: t('settings.absenceSms'),
                type: 'checkbox',
                help: t('settings.absenceSmsHelp'),
              },
            ]}
            submitLabel={t('action.save')}
            onSubmit={save}
          />
        </section>
        <ModuleSwitches />
      </div>
    </>
  );
}
