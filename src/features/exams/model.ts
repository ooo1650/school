import type { OptionSource } from '@/components/fields';

export interface Result {
  id: number;
  exam: number;
  exam_name: string;
  academic_year_name: string;
  status: 'published' | 'unlocked';
  student: number;
  student_name: string;
  section_name: string;
  percent: string;
  gpa: string | null;
  grade: string;
  passed: boolean;
  lines: {
    id: number;
    subject: string;
    theory: string;
    theory_full: string;
    practical: string;
    practical_full: string;
    percent: string;
    grade: string;
    is_absent: boolean;
  }[];
}

export const examSource: OptionSource = {
  endpoint: '/exams/',
  label: (row: { name: string; academic_year_name: string }) =>
    `${row.name} (${row.academic_year_name})`,
};

/** "60.00" reads better as "60"; "22.50" as "22.5". */
export const trimMarks = (marks: string) =>
  marks.includes('.') ? marks.replace(/\.?0+$/, '') : marks;
