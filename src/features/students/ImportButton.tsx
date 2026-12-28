import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/Button';
import { Modal } from '@/components/Modal';
import { errorMessage } from '@/components/states';
import { useToast } from '@/components/Toast';
import { api, ApiError } from '@/lib/api';

const COLUMNS =
  'admission_no,full_name,date_of_birth,gender,class,section,roll_no,admission_date,phone,address,guardian_name,guardian_phone,guardian_email,guardian_relation,name_np,ethnicity,mother_tongue,iemis_no,birth_certificate_no';

export function ImportButton() {
  const { t } = useTranslation();
  const id = useId();
  const client = useQueryClient();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const mutation = useMutation({
    mutationFn: (chosen: File) => {
      const body = new FormData();
      body.set('file', chosen);
      return api.post<{ imported: number }>('/students/import/', body);
    },
    onSuccess: async ({ imported }) => {
      await client.invalidateQueries({ queryKey: ['resource'] });
      setOpen(false);
      toast(t('students.imported', { count: imported }));
    },
  });
  const rows = mutation.error instanceof ApiError ? mutation.error.fields?.file : null;

  return (
    <>
      <Button
        variant="secondary"
        onClick={() => {
          setFile(null);
          mutation.reset();
          setOpen(true);
        }}
      >
        {t('students.import')}
      </Button>
      {open && (
        <Modal title={t('students.import')} onClose={() => setOpen(false)}>
          <p>{t('students.importText')}</p>
          <p className="mt-2">
            <a
              className="rounded text-brand-700 underline"
              download="students-template.csv"
              href={`data:text/csv;charset=utf-8,${encodeURIComponent(COLUMNS)}`}
            >
              {t('students.template')}
            </a>
          </p>
          <label htmlFor={id} className="mt-4 block font-medium">
            {t('students.csvFile')}
          </label>
          <input
            id={id}
            type="file"
            accept=".csv,text/csv"
            onChange={(event) => {
              setFile(event.target.files?.[0] ?? null);
              mutation.reset();
            }}
            className="mt-1 max-w-full"
          />
          {mutation.isError && (
            <div role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-red-800">
              <p className="font-medium">{t('students.importFailed')}</p>
              <ul className="mt-1 list-disc pl-5">
                {(Array.isArray(rows)
                  ? rows.map(String)
                  : [errorMessage(mutation.error, t('state.errorText'))]
                ).map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          )}
          <div className="mt-6 flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setOpen(false)}>
              {t('action.cancel')}
            </Button>
            <Button
              disabled={!file}
              busy={mutation.isPending}
              onClick={() => file && mutation.mutate(file)}
            >
              {t('students.import')}
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}
