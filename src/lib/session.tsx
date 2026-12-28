import { useQuery, useQueryClient, type Query } from '@tanstack/react-query';
import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { ErrorState, LoadingState } from '@/components/states';
import {
  api,
  refreshSession,
  selectedSchool,
  setAccessToken,
  setSessionExpiredHandler,
} from './api';
import { formatDate, formatDateTime, type DateDisplay } from './dates';
import { formatMoney } from './money';

export interface Session {
  user: { id: number; email: string; full_name: string; phone: string; photo: string | null };
  roles: string[];
  permissions: string[];
  school: {
    id: number;
    name: string;
    logo: string | null;
    currency: string;
    timezone: string;
    date_display: DateDisplay;
    weekly_days_off: number[];
  } | null;
  disabled_modules: string[];
}

export interface Access {
  permission?: string;
  /** school: needs an open school. platform: only while no school is open. */
  scope?: 'school' | 'platform';
}

export function canAccess(session: Session, { permission, scope }: Access): boolean {
  if (scope === 'school' && !session.school) return false;
  if (scope === 'platform' && session.school) return false;
  if (!permission) return true;
  const module = permission.split('.')[0] ?? '';
  return session.permissions.includes(permission) && !session.disabled_modules.includes(module);
}

interface SessionContextValue {
  session: Session | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  openSchool: (id: number | null) => Promise<void>;
}

const SessionContext = createContext<SessionContextValue | null>(null);
export const SESSION_KEY = ['session'];
const notSession = (query: Query) => query.queryKey[0] !== SESSION_KEY[0];

export function SessionProvider({ children }: { children: ReactNode }) {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: SESSION_KEY,
    queryFn: async () => ((await refreshSession()) ? api.get<Session>('/auth/session/') : null),
    staleTime: Infinity,
    retry: false,
  });

  useEffect(() => {
    setSessionExpiredHandler(() => {
      setAccessToken(null);
      client.setQueryData(SESSION_KEY, null);
    });
  }, [client]);

  const value = useMemo<SessionContextValue>(() => {
    const load = async () => {
      const session = await api.get<Session>('/auth/session/');
      client.setQueryData(SESSION_KEY, session);
      // Nothing cached for the previous person or school may stay, on screen or off it.
      void client.resetQueries({ predicate: notSession });
    };
    return {
      session: query.data ?? null,
      login: async (email, password) => {
        const { access } = await api.post<{ access: string }>('/auth/login/', { email, password });
        selectedSchool.clear();
        setAccessToken(access);
        await load();
      },
      logout: async () => {
        await api.post('/auth/logout/');
        setAccessToken(null);
        selectedSchool.clear();
        // The session itself is changed, not removed: the page is watching it.
        client.setQueryData(SESSION_KEY, null);
        client.removeQueries({ predicate: notSession });
      },
      openSchool: async (id) => {
        if (id === null) selectedSchool.clear();
        else selectedSchool.set(id);
        await load();
      },
    };
  }, [client, query.data]);

  if (query.isPending) return <LoadingState />;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSessionContext(): SessionContextValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useSessionContext must be used inside SessionProvider');
  return value;
}

/** The signed-in session. Only for pages behind RequireSession. */
export function useSession(): Session {
  const { session } = useSessionContext();
  if (!session) throw new Error('useSession needs a signed-in user');
  return session;
}

export function useCan() {
  const session = useSession();
  return (access: Access) => canAccess(session, access);
}

export function useDates() {
  const { school } = useSession();
  const display = school?.date_display ?? 'AD';
  const zone = school?.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  return {
    display,
    date: (iso: string | null | undefined) => formatDate(iso, display),
    dateTime: (iso: string | null) => formatDateTime(iso, display, zone),
  };
}

export function useMoney() {
  const currency = useSession().school?.currency ?? 'NPR';
  return (amount: string | null | undefined) => formatMoney(amount, currency);
}
