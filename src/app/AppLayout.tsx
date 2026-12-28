import { useMutation, useQuery } from '@tanstack/react-query';
import { Suspense, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, Outlet, ScrollRestoration, useLocation, useNavigate } from 'react-router';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { LoadingState } from '@/components/states';
import { api } from '@/lib/api';
import { useCan, useSession, useSessionContext } from '@/lib/session';
import { RoleSwitcher } from '@/demo/RoleSwitcher';
import { useHouse } from './house';
import { useMenu, type NavRoute } from './menu';
import { PageTitle, TabBar } from './MobileNav';

/** Past this many pages, groups fold away and a finder appears. */
const FEW = 14;

function NavItem({ route, onNavigate }: { route: NavRoute; onNavigate?: () => void }) {
  const { t } = useTranslation();
  return (
    <li>
      <NavLink
        to={route.path}
        end
        onClick={onNavigate}
        className={({ isActive }) =>
          `flex min-h-10 items-center gap-3 rounded-lg px-3 ${isActive ? 'bg-brand-100 font-semibold text-brand-900' : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'}`
        }
      >
        <Icon name={route.nav.icon} />
        {t(route.nav.label)}
      </NavLink>
    </li>
  );
}

function Sidebar() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const [find, setFind] = useState('');
  const { groups, all } = useMenu();
  const wanted = find.trim().toLowerCase();
  const found = all.filter((route) => t(route.nav.label).toLowerCase().includes(wanted));

  return (
    <nav aria-label={t('nav.main')} className="flex flex-col gap-1 p-3">
      {all.length > FEW && (
        <label className="relative mb-2 block">
          <span className="sr-only">{t('nav.find')}</span>
          <Icon name="search" className="absolute top-3 left-3 size-4 text-slate-500" />
          <input
            type="search"
            value={find}
            onChange={(event) => setFind(event.target.value)}
            placeholder={t('nav.find')}
            className="min-h-10 w-full rounded-lg bg-slate-100 pr-3 pl-9 placeholder:text-slate-600"
          />
        </label>
      )}
      {wanted ? (
        <ul>
          {found.map((route) => (
            <NavItem key={route.path} route={route} onNavigate={() => setFind('')} />
          ))}
          {!found.length && <li className="px-3 py-2 text-slate-600">{t('nav.noneFound')}</li>}
        </ul>
      ) : (
        [...groups].map(([group, routes]) => {
          const list = (
            <ul>
              {routes.map((route) => (
                <NavItem key={route.path} route={route} />
              ))}
            </ul>
          );
          if (!group) return <div key={group}>{list}</div>;
          if (all.length <= FEW)
            return (
              <div key={group} className="mt-3">
                <p className="px-3 pb-1 text-sm font-medium text-slate-500">{t(group)}</p>
                {list}
              </div>
            );
          const current = routes.some((route) => route.path === pathname);
          return (
            // The key opens the group again when the page inside it changes from elsewhere.
            <details key={`${group}-${current}`} open={current} className="group">
              <summary className="flex min-h-10 list-none items-center justify-between rounded-lg px-3 font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900">
                {t(group)}
                <Icon
                  name="chevron"
                  className="size-4 text-slate-400 transition-transform duration-150 group-open:rotate-90"
                />
              </summary>
              <div className="mb-2 ml-2 border-l border-slate-200 pl-1">{list}</div>
            </details>
          );
        })
      )}
    </nav>
  );
}

function Bell() {
  const { t } = useTranslation();
  const query = useQuery({
    queryKey: ['notifications', 'unread'],
    queryFn: () => api.get<{ unread: number }>('/notifications/unread/'),
    refetchInterval: 60_000,
  });
  const count = query.data?.unread ?? 0;
  return (
    <Link
      to="/notifications"
      aria-label={t('notifications.open', { count })}
      className="relative flex size-11 shrink-0 items-center justify-center rounded-lg hover:bg-slate-100"
    >
      <Icon name="bell" />
      {count > 0 && (
        <span
          key={count}
          className="absolute top-1 right-1 min-w-5 animate-appear rounded-full bg-red-700 px-1 text-center text-xs leading-5 font-semibold text-white"
        >
          {count > 99 ? '99+' : count}
        </span>
      )}
    </Link>
  );
}

export function AppLayout() {
  const { t } = useTranslation();
  const session = useSession();
  const { logout, openSchool } = useSessionContext();
  const navigate = useNavigate();
  const signOut = useMutation({ mutationFn: logout });
  const leave = useMutation({
    mutationFn: () => openSchool(null),
    onSuccess: () => navigate('/platform/schools'),
  });
  const can = useCan();
  useHouse(session.roles[0]);
  const isOwner = session.roles.includes('super_admin');

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[16rem_1fr]">
      {/* Each page keeps its place, so filtering a list doesn't jump to the top. */}
      <ScrollRestoration getKey={(location) => location.pathname} />
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-white p-3 focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        {t('nav.skip')}
      </a>
      <aside className="hidden border-r border-slate-200 bg-white [scrollbar-color:var(--color-slate-300)_transparent] [scrollbar-width:thin] lg:sticky lg:top-0 lg:block lg:h-dvh lg:overflow-y-auto">
        <div className="flex h-16 items-center px-4">
          <Link
            to="/"
            className="flex min-w-0 items-center gap-3 rounded font-display text-lg font-semibold"
          >
            {session.school?.logo ? (
              <img src={session.school.logo} alt="" className="size-9 rounded object-cover" />
            ) : (
              <span className="flex size-9 shrink-0 items-center justify-center rounded-l-sm rounded-r-lg bg-brand-700 text-white">
                <Icon name="school" />
              </span>
            )}
            <span className="line-clamp-2 leading-tight">
              {session.school?.name ?? t('app.platform')}
            </span>
          </Link>
        </div>
        <Sidebar />
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex min-h-14 items-center justify-between gap-1 border-b border-slate-200 bg-white px-4 pt-[env(safe-area-inset-top)] max-lg:pr-2 lg:min-h-16 lg:gap-3">
          <PageTitle />
          <RoleSwitcher />
          <div className="flex shrink-0 items-center gap-2">
            {isOwner && session.school && (
              <Button
                small
                variant="secondary"
                busy={leave.isPending}
                onClick={() => leave.mutate()}
                className="max-lg:hidden"
              >
                {t('nav.leaveSchool')}
              </Button>
            )}
            {can({ permission: 'communication.view', scope: 'school' }) && <Bell />}
            <Link
              to="/profile"
              aria-label={session.user.full_name}
              className="flex min-h-11 min-w-0 items-center gap-2 rounded-lg px-2 hover:bg-slate-100 max-lg:hidden"
            >
              {session.user.photo ? (
                <img src={session.user.photo} alt="" className="size-8 rounded-full object-cover" />
              ) : (
                <span
                  aria-hidden="true"
                  className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-100 font-semibold text-brand-800"
                >
                  {session.user.full_name.charAt(0)}
                </span>
              )}
              <span className="hidden max-w-40 truncate 2xl:inline">{session.user.full_name}</span>
            </Link>
            <Button
              small
              variant="ghost"
              busy={signOut.isPending}
              onClick={() => signOut.mutate()}
              className="whitespace-nowrap max-lg:hidden"
            >
              {t('nav.signOut')}
            </Button>
          </div>
        </header>
        {(signOut.isError || leave.isError) && (
          <p role="alert" className="bg-red-50 px-4 py-2 text-red-800">
            {t('state.errorText')}
          </p>
        )}
        <main
          id="main"
          tabIndex={-1}
          className="mx-auto w-full max-w-[96rem] flex-1 p-4 pb-[calc(var(--tabbar)+6rem)] outline-none lg:p-8 2xl:px-12"
        >
          <Suspense fallback={<LoadingState />}>
            {/* A different person starts with fresh pages: no open dialogs or half-filled forms. */}
            <Outlet key={session.user.id} />
          </Suspense>
        </main>
        <TabBar
          key={session.user.id}
          onSignOut={() => signOut.mutate()}
          onLeaveSchool={isOwner && session.school ? () => leave.mutate() : undefined}
        />
      </div>
    </div>
  );
}
