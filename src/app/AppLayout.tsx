import { useMutation, useQuery } from '@tanstack/react-query';
import { Suspense, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { LoadingState } from '@/components/states';
import { api } from '@/lib/api';
import { useCan, useSession, useSessionContext } from '@/lib/session';
import { RoleSwitcher } from '@/demo/RoleSwitcher';
import type { FeatureRoute } from './feature';
import { features } from './features';
import { useHouse } from './house';

type NavRoute = FeatureRoute & { nav: NonNullable<FeatureRoute['nav']> };

/** Past this many pages, groups fold away and a finder appears. */
const FEW = 14;

function NavItem({ route, onNavigate }: { route: NavRoute; onNavigate: () => void }) {
  const { t } = useTranslation();
  return (
    <li>
      <NavLink
        to={route.path}
        end
        onClick={onNavigate}
        className={({ isActive }) =>
          // The open page is a tab that joins the paper beside it.
          `flex min-h-11 items-center gap-3 rounded-l-lg px-3 lg:min-h-10 ${isActive ? 'bg-slate-100 font-semibold text-brand-800 max-lg:rounded-r-lg' : 'text-brand-100 hover:bg-brand-800 hover:text-white'}`
        }
      >
        <Icon name={route.nav.icon} />
        {t(route.nav.label)}
      </NavLink>
    </li>
  );
}

function Sidebar({ onNavigate }: { onNavigate: () => void }) {
  const { t } = useTranslation();
  const can = useCan();
  const { pathname } = useLocation();
  const [find, setFind] = useState('');
  const groups = new Map<string, NavRoute[]>();
  for (const feature of features)
    for (const route of feature.routes)
      if (route.nav && can(route)) {
        const key = feature.group ?? '';
        groups.set(key, [...(groups.get(key) ?? []), route as NavRoute]);
      }
  const all = [...groups.values()].flat();
  const wanted = find.trim().toLowerCase();
  const found = all.filter((route) => t(route.nav.label).toLowerCase().includes(wanted));

  return (
    <nav aria-label={t('nav.main')} className="flex flex-col gap-1 py-3 pl-3 max-lg:pr-3">
      {all.length > FEW && (
        <label className="relative mb-2 block lg:mr-3">
          <span className="sr-only">{t('nav.find')}</span>
          <Icon name="search" className="absolute top-3 left-3 size-4 text-brand-200" />
          <input
            type="search"
            value={find}
            onChange={(event) => setFind(event.target.value)}
            placeholder={t('nav.find')}
            className="min-h-10 w-full rounded-lg bg-brand-950 pr-3 pl-9 text-white placeholder:text-brand-200"
          />
        </label>
      )}
      {wanted ? (
        <ul>
          {found.map((route) => (
            <NavItem
              key={route.path}
              route={route}
              onNavigate={() => {
                setFind('');
                onNavigate();
              }}
            />
          ))}
          {!found.length && <li className="px-3 py-2 text-brand-200">{t('nav.noneFound')}</li>}
        </ul>
      ) : (
        [...groups].map(([group, routes]) => {
          const list = (
            <ul>
              {routes.map((route) => (
                <NavItem key={route.path} route={route} onNavigate={onNavigate} />
              ))}
            </ul>
          );
          if (!group) return <div key={group}>{list}</div>;
          if (all.length <= FEW)
            return (
              <div key={group} className="mt-3">
                <p className="px-3 pb-1 text-sm font-medium text-brand-200">{t(group)}</p>
                {list}
              </div>
            );
          const current = routes.some((route) => route.path === pathname);
          return (
            // The key opens the group again when the page inside it changes from elsewhere.
            <details key={`${group}-${current}`} open={current} className="group">
              <summary className="flex min-h-10 list-none items-center justify-between rounded-lg px-3 font-medium text-brand-100 hover:bg-brand-800 hover:text-white lg:mr-3">
                {t(group)}
                <Icon
                  name="chevron"
                  className="size-4 transition-transform duration-150 group-open:rotate-90"
                />
              </summary>
              <div className="mb-2 ml-2 border-l border-brand-700 pl-1">{list}</div>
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
  const { pathname } = useLocation();
  // The menu belongs to the page it was opened on, so navigating closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const menuOpen = openOn === pathname;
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
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-white p-3 focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        {t('nav.skip')}
      </a>
      <aside
        className={`${menuOpen ? 'fixed inset-0 z-40 overflow-y-auto' : 'hidden'} bg-brand-900 text-white [scrollbar-color:var(--color-brand-800)_transparent] [scrollbar-width:thin] lg:sticky lg:top-0 lg:block lg:h-dvh lg:overflow-y-auto`}
      >
        <div className="flex h-16 items-center justify-between gap-3 px-4">
          <Link
            to="/"
            className="flex min-w-0 items-center gap-3 rounded font-display text-lg font-semibold"
          >
            {session.school?.logo ? (
              <img src={session.school.logo} alt="" className="size-9 rounded object-cover" />
            ) : (
              <span className="flex size-9 shrink-0 items-center justify-center rounded-l-sm rounded-r-lg bg-white text-brand-800">
                <Icon name="school" />
              </span>
            )}
            <span className="line-clamp-2 leading-tight">
              {session.school?.name ?? t('app.platform')}
            </span>
          </Link>
          <button
            type="button"
            aria-label={t('nav.closeMenu')}
            onClick={() => setOpenOn(null)}
            className="flex size-11 items-center justify-center rounded-lg hover:bg-brand-900 lg:hidden"
          >
            <Icon name="close" />
          </button>
        </div>
        <Sidebar onNavigate={() => setOpenOn(null)} />
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-2 sm:gap-3 border-b border-slate-200 bg-white px-4">
          <button
            type="button"
            aria-label={t('nav.openMenu')}
            aria-expanded={menuOpen}
            onClick={() => setOpenOn(pathname)}
            className="flex size-11 items-center justify-center rounded-lg hover:bg-slate-100 lg:hidden"
          >
            <Icon name="menu" />
          </button>
          <RoleSwitcher />
          <div className="flex min-w-0 items-center gap-2">
            {isOwner && session.school && (
              <Button
                small
                variant="secondary"
                busy={leave.isPending}
                onClick={() => leave.mutate()}
              >
                {t('nav.leaveSchool')}
              </Button>
            )}
            {can({ permission: 'communication.view', scope: 'school' }) && <Bell />}
            <Link
              to="/profile"
              aria-label={session.user.full_name}
              className="flex min-h-11 min-w-0 items-center gap-2 rounded-lg px-2 hover:bg-slate-100"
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
              className="whitespace-nowrap"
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
          className="mx-auto w-full max-w-7xl flex-1 p-4 outline-none lg:px-8 lg:py-8"
        >
          <Suspense fallback={<LoadingState />}>
            {/* A different person starts with fresh pages: no open dialogs or half-filled forms. */}
            <Outlet key={session.user.id} />
          </Suspense>
        </main>
      </div>
    </div>
  );
}
