import type { TFunction } from 'i18next';

export interface AuditEntry {
  id: number;
  action: string;
  object_label: string;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  actor_name: string | null;
  ip_address: string | null;
  created_at: string;
}

/** "user.updated" becomes readable text. New actions fall back to their code. */
export const actionLabel = (t: TFunction, action: string) =>
  t(`auditAction.${action.replace('.', '_')}`, { defaultValue: action });
