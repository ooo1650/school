import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import type { FieldValues } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import type { z } from 'zod';
import { api, type Page } from '@/lib/api';
import { useCan } from '@/lib/session';
import { AsyncButton } from './AsyncButton';
import { Button } from './Button';
import { ConfirmDialog } from './ConfirmDialog';
import { DataTable, Pagination, type Column } from './DataTable';
import type { FieldDef } from './fields';
import { FilterBar, type FilterDef } from './FilterBar';
import { Form } from './Form';
import { Icon } from './Icon';
import { Menu } from './Menu';
import { Modal } from './Modal';
import { PageHeader } from './PageHeader';
import { EmptyState, ErrorState, ListSkeleton } from './states';
import { useToast } from './Toast';

export interface FormConfig {
  fields: FieldDef[];
  schema: z.ZodType<FieldValues, FieldValues>;
  defaults: FieldValues;
  /** Reshapes the form's values into the request body. */
  toBody?: (values: FieldValues) => unknown;
}

export interface RowAction<T> {
  label: string;
  /** Shown before the action runs. */
  confirm: string;
  /** Asks for details in a form instead of a plain confirmation. */
  form?: FormConfig | ((row: T) => FormConfig);
  danger?: boolean;
  visible?: (row: T) => boolean;
  run: (row: T, body: unknown) => Promise<unknown>;
  done?: string;
}

interface Props<T> {
  title: string;
  text?: string;
  trail?: string[];
  endpoint: string;
  columns: Column<T>[];
  filters?: FilterDef[];
  searchable?: boolean;
  /** Permission needed to add, change and run row actions. */
  manage?: string;
  create?: FormConfig;
  /** What the add button says, such as "Lend a book". */
  addLabel?: string;
  edit?: FormConfig;
  rowActions?: RowAction<T>[];
  /** Actions that only read, such as downloads. Shown to everyone and run at once. */
  viewActions?: {
    label: string;
    visible?: (row: T) => boolean;
    run: (row: T) => Promise<unknown>;
  }[];
  /** Extra buttons beside the title. */
  headerActions?: ReactNode;
  /** The main button, when it isn't simply adding a record. Give it `floating`. */
  mainAction?: ReactNode;
  children?: ReactNode;
}

const RESERVED = ['page', 'ordering'];

/** Form inputs hold strings, so a row is converted before editing. */
function toFormValues(defaults: FieldValues, row: Record<string, unknown>): FieldValues {
  return Object.fromEntries(
    Object.entries(defaults).map(([name, fallback]) => {
      const value = row[name];
      if (typeof fallback === 'boolean') return [name, !!value];
      if (Array.isArray(fallback)) return [name, Array.isArray(value) ? value.map(String) : []];
      return [name, value === null || value === undefined ? '' : String(value)];
    }),
  );
}

/** List, search, filter, sort, add, edit and act on one kind of record. */
export function ResourcePage<T extends { id: number }>({
  title,
  text,
  trail,
  endpoint,
  columns,
  filters = [],
  searchable = true,
  manage,
  create,
  addLabel,
  edit,
  rowActions = [],
  viewActions = [],
  headerActions,
  mainAction,
  children,
}: Props<T>) {
  const { t } = useTranslation();
  const can = useCan();
  const toast = useToast();
  const client = useQueryClient();
  const [params, setParams] = useSearchParams();
  const [editing, setEditing] = useState<T | 'new' | null>(null);
  const [confirming, setConfirming] = useState<{ action: RowAction<T>; row: T } | null>(null);
  const canManage = !!manage && can({ permission: manage });

  const values = Object.fromEntries(params);
  const query = useQuery({
    queryKey: ['resource', endpoint, values],
    queryFn: () => api.get<Page<T>>(endpoint, values),
    placeholderData: keepPreviousData,
  });

  const change = (name: string, value: string) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value) next.set(name, value);
        else next.delete(name);
        if (name !== 'page') next.delete('page');
        return next;
      },
      { replace: true },
    );

  const refresh = () =>
    Promise.all([
      client.invalidateQueries({ queryKey: ['resource'] }),
      client.invalidateQueries({ queryKey: ['options'] }),
      client.invalidateQueries({ queryKey: ['dashboard'] }),
    ]);

  const runAction = async (action: RowAction<T>, row: T, body?: unknown) => {
    await action.run(row, body);
    await refresh();
    toast(action.done ?? t('form.saved'));
  };

  const config = editing === 'new' ? create : edit;
  const save = async (values: FieldValues) => {
    const body = config?.toBody ? config.toBody(values) : values;
    if (editing === 'new') await api.post(endpoint, body);
    else if (editing) await api.patch(`${endpoint}${editing.id}/`, body);
    await refresh();
    setEditing(null);
    toast(t('form.saved'));
  };

  const filtered = Object.keys(values).some((name) => !RESERVED.includes(name));
  const showActions = viewActions.length > 0 || (canManage && (!!edit || rowActions.length > 0));
  const actionForm =
    typeof confirming?.action.form === 'function'
      ? confirming.action.form(confirming.row)
      : confirming?.action.form;

  let body: ReactNode;
  if (query.isPending) body = <ListSkeleton />;
  else if (query.isError)
    body = <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  else if (query.data.results.length === 0)
    body = (
      <EmptyState text={filtered ? t('state.noMatches') : undefined}>
        {filtered && (
          <Button variant="secondary" onClick={() => setParams({}, { replace: true })}>
            {t('table.clear')}
          </Button>
        )}
      </EmptyState>
    );
  else
    body = (
      <>
        <DataTable
          caption={title}
          columns={columns}
          rows={query.data.results}
          ordering={values.ordering}
          onSort={(ordering) => change('ordering', ordering)}
          actions={
            showActions
              ? (row) => {
                  const actions = [
                    ...(canManage ? rowActions : [])
                      .filter((action) => action.visible?.(row) ?? true)
                      .map((action) => ({
                        label: action.label,
                        danger: action.danger,
                        run: () => setConfirming({ action, row }),
                      })),
                    ...(canManage && edit
                      ? [
                          {
                            label: t('action.edit'),
                            danger: false,
                            run: () => setEditing(row),
                          },
                        ]
                      : []),
                  ].sort((a, b) => Number(!!a.danger) - Number(!!b.danger));
                  // Destructive actions come last. Two actions fit beside a row; with more, the
                  // main one stays and the rest move to a menu.
                  const shown = actions.length > 2 ? actions.slice(0, 1) : actions;
                  const hidden = actions.slice(shown.length);
                  return (
                    <>
                      {viewActions
                        .filter((action) => action.visible?.(row) ?? true)
                        .map((action) => (
                          <AsyncButton
                            key={action.label}
                            label={action.label}
                            run={() => action.run(row)}
                          />
                        ))}
                      {shown.map((action) => (
                        <Button key={action.label} small variant="ghost" onClick={action.run}>
                          {action.label}
                        </Button>
                      ))}
                      {hidden.length > 0 && <Menu label={t('action.more')} items={hidden} />}
                    </>
                  );
                }
              : undefined
          }
        />
        <Pagination
          page={query.data.page}
          totalPages={query.data.total_pages}
          count={query.data.count}
          onChange={(next) => change('page', next === 1 ? '' : String(next))}
        />
      </>
    );

  return (
    <>
      <PageHeader
        title={title}
        text={text}
        trail={trail}
        action={
          mainAction ??
          (canManage && create && (
            <Button floating onClick={() => setEditing('new')}>
              <Icon name="plus" className="size-4" />
              {addLabel ?? t('action.add')}
            </Button>
          ))
        }
      >
        {headerActions && <div className="flex flex-wrap gap-2">{headerActions}</div>}
      </PageHeader>
      {children}
      <section className="card bleed" aria-busy={query.isFetching}>
        {(searchable || filters.length > 0) && (
          <FilterBar
            search={searchable ? (values.search ?? '') : undefined}
            filters={filters}
            values={values}
            onChange={change}
          />
        )}
        {body}
      </section>

      {editing && config && (
        <Modal
          title={
            editing === 'new' && addLabel
              ? addLabel
              : t(editing === 'new' ? 'form.addTitle' : 'form.editTitle', { name: title })
          }
          onClose={() => setEditing(null)}
        >
          <Form
            schema={config.schema}
            fields={config.fields}
            defaultValues={
              editing === 'new'
                ? config.defaults
                : toFormValues(config.defaults, editing as unknown as Record<string, unknown>)
            }
            submitLabel={t('action.save')}
            onSubmit={save}
            onCancel={() => setEditing(null)}
          />
        </Modal>
      )}
      {confirming && actionForm && (
        <Modal title={confirming.action.label} onClose={() => setConfirming(null)}>
          <p className="mb-4 text-slate-700">{confirming.action.confirm}</p>
          <Form
            schema={actionForm.schema}
            fields={actionForm.fields}
            defaultValues={actionForm.defaults}
            submitLabel={confirming.action.label}
            onSubmit={async (values) => {
              const body = actionForm.toBody ? actionForm.toBody(values) : values;
              await runAction(confirming.action, confirming.row, body);
              setConfirming(null);
            }}
            onCancel={() => setConfirming(null)}
          />
        </Modal>
      )}
      {confirming && !actionForm && (
        <ConfirmDialog
          title={confirming.action.label}
          text={confirming.action.confirm}
          confirmLabel={confirming.action.label}
          danger={confirming.action.danger}
          onConfirm={() => runAction(confirming.action, confirming.row)}
          onClose={() => setConfirming(null)}
        />
      )}
    </>
  );
}
