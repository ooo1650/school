import { useQuery } from '@tanstack/react-query';
import { listAll } from '@/lib/api';
import { useCan, useSession } from '@/lib/session';

interface Section {
  id: number;
  name: string;
  class_name: string;
}

/** The sections this person may mark: all of them for admins, the assigned ones for teachers. */
export function useMySections() {
  const seesAll = useCan()({ permission: 'attendance.staff' });
  const me = useSession().user.id;
  const query = useQuery({
    queryKey: ['options', 'my-sections', me],
    queryFn: async () => {
      const [sections, leads, teaches] = await Promise.all([
        listAll<Section>('/sections/', { is_active: true }),
        seesAll ? [] : listAll<{ section: number }>('/class-teachers/'),
        seesAll ? [] : listAll<{ section: number }>('/teacher-assignments/'),
      ]);
      // The class teacher's own section comes first.
      const order = [...leads, ...teaches].map((row) => row.section);
      return seesAll
        ? sections
        : sections
            .filter((s) => order.includes(s.id))
            .sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
    },
  });
  return {
    ...query,
    options: (query.data ?? []).map((s) => ({
      value: String(s.id),
      label: `${s.class_name} ${s.name}`,
    })),
  };
}
