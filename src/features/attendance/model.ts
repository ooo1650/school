export const STATUSES = ['present', 'late', 'absent', 'leave'] as const;
export type Status = (typeof STATUSES)[number];

export interface SheetRow {
  id: number;
  name: string;
  roll_no: number | null;
  status: Status | null;
  note: string;
}

export interface Sheet {
  closed: string | null;
  rows: SheetRow[];
}

export interface ReportRow {
  id: number;
  name: string;
  roll_no: number | null;
  present: number;
  late: number;
  absent: number;
  leave: number;
  marked: number;
  percent: number | null;
}
