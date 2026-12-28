import type { ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { NoPermissionState } from '@/components/states';
import { useCan, useSessionContext, type Access } from '@/lib/session';

export function RequireSession() {
  const { session } = useSessionContext();
  const location = useLocation();
  if (!session) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  return <Outlet />;
}

export function SignedOutOnly() {
  const { session } = useSessionContext();
  const from = (useLocation().state as { from?: string } | null)?.from;
  return session ? <Navigate to={from ?? '/'} replace /> : <Outlet />;
}

/** The server decides; this only avoids showing pages that would be refused. */
export function RequireAccess({ access, children }: { access: Access; children: ReactNode }) {
  const can = useCan();
  return can(access) ? children : <NoPermissionState />;
}
