import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate } from 'react-router';
import { Icon } from '@/components/Icon';
import { usePageTitle } from '@/components/pageTitle';
import { Sheet } from '@/components/Sheet';
import { useSession } from '@/lib/session';
import { useMenu, useTabs, type NavRoute } from './menu';

/** Tab names are shorter than page names, and none may wrap. */
const SHORT: Record<string, string> = {
  '/': 'nav.home',
  '/attendance': 'nav.attendanceGroup',
  '/fees': 'nav.feesGroup',
  '/accounts': 'nav.accountsGroup',
  '/library/loans': 'tab.loans',
  '/audit-log': 'tab.activity',
};

/** The left of the phone's title bar: the school on Home, then the page's name with a way back. */
export function PageTitle() {
  const { t } = useTranslation();
  const { school, roles } = useSession();
  const { pathname, key } = useLocation();
  const navigate = useNavigate();
  const tabs = useTabs(roles[0], !!school);
  const { all } = useMenu();
  const title = usePageTitle();
  const route = all.find((item) => item.path === pathname);
  const home = pathname === '/';
  const isTab = tabs.some((tab) => tab.path === pathname);
  return (
    <div className="mr-2 flex min-w-0 flex-1 items-center lg:hidden">
      {home && (
        <span className="mr-2.5 flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-brand-100 text-brand-800">
          {school?.logo ? <img src={school.logo} alt="" /> : <Icon name="school" />}
        </span>
      )}
      {!isTab && (
        <button
          type="button"
          aria-label={t('nav.back')}
          // Opened from a link, there is nothing in the app to go back to.
          onClick={() => void (key === 'default' ? navigate('/') : navigate(-1))}
          className="-ml-3 flex size-11 shrink-0 items-center justify-center rounded-full active:bg-slate-100"
        >
          <Icon name="chevron" className="size-6 rotate-180" />
        </button>
      )}
      {/* The page has its own heading for screen readers. */}
      <p
        aria-hidden="true"
        className={`truncate font-display leading-tight font-semibold ${home ? 'text-lg' : 'text-xl'}`}
      >
        {home ? (school?.name ?? t('app.platform')) : (title ?? (route && t(route.nav.label)))}
      </p>
    </div>
  );
}

function Tile({ route, onOpen }: { route: NavRoute; onOpen: () => void }) {
  const { t } = useTranslation();
  const active = useLocation().pathname === route.path;
  return (
    <li>
      <Link
        to={route.path}
        onClick={onOpen}
        aria-current={active ? 'page' : undefined}
        className="flex flex-col items-center gap-1.5 rounded-2xl px-0.5 py-2 text-center text-[0.8125rem] leading-4 active:bg-slate-100"
      >
        <span
          className={`flex size-12 items-center justify-center rounded-2xl ${active ? 'bg-brand-700 text-white' : 'bg-brand-100 text-brand-800'}`}
        >
          <Icon name={route.nav.icon} />
        </span>
        <span className="w-full break-words">{t(route.nav.label)}</span>
      </Link>
    </li>
  );
}

interface MenuProps {
  onClose: () => void;
  onSignOut: () => void;
  onLeaveSchool?: () => void;
}

/** Every page as a grid of tiles, with the person's own account above. */
function MenuSheet({ onClose, onSignOut, onLeaveSchool }: MenuProps) {
  const { t } = useTranslation();
  const { user, roles } = useSession();
  const { groups, all } = useMenu();
  const [find, setFind] = useState('');
  const wanted = find.trim().toLowerCase();
  const found = all.filter((route) => t(route.nav.label).toLowerCase().includes(wanted));
  const grid = (routes: NavRoute[], close: () => void) => (
    <ul className="grid grid-cols-4 gap-x-1 gap-y-1 sm:grid-cols-5">
      {routes.map((route) => (
        <Tile key={route.path} route={route} onOpen={close} />
      ))}
    </ul>
  );
  const account = 'flex min-h-12 w-full items-center gap-3 rounded-xl px-2 text-left font-medium';
  return (
    <Sheet title={t('nav.menu')} onClose={onClose}>
      {(close) => (
        // As tall for one match as for all of them, so the sheet doesn't jump while typing.
        <div className="min-h-[70dvh]">
          <Link
            to="/profile"
            onClick={close}
            className="flex items-center gap-3 rounded-2xl bg-brand-50 p-3"
          >
            {user.photo ? (
              <img src={user.photo} alt="" className="size-11 rounded-full object-cover" />
            ) : (
              <span
                aria-hidden="true"
                className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-200 text-lg font-semibold text-brand-900"
              >
                {user.full_name.charAt(0)}
              </span>
            )}
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{user.full_name}</span>
              <span className="block text-sm text-slate-600">{t(`role.${roles[0]}`)}</span>
            </span>
            <Icon name="chevron" className="size-4 text-slate-500" />
          </Link>
          {all.length > 12 && (
            <label className="relative mt-3 block">
              <span className="sr-only">{t('nav.find')}</span>
              <Icon name="search" className="absolute top-3.5 left-3.5 size-4 text-slate-500" />
              <input
                type="search"
                value={find}
                onChange={(event) => setFind(event.target.value)}
                placeholder={t('nav.find')}
                className="min-h-11 w-full rounded-xl bg-slate-100 pr-3 pl-10"
              />
            </label>
          )}
          {wanted ? (
            <div className="mt-3">
              {grid(found, close)}
              {!found.length && <p className="px-2 text-slate-600">{t('nav.noneFound')}</p>}
            </div>
          ) : (
            [...groups].map(([group, routes]) => (
              <section key={group} className="mt-4">
                {group && <h3 className="px-1 pb-1 font-medium text-slate-600">{t(group)}</h3>}
                {grid(routes, close)}
              </section>
            ))
          )}
          <div className="mt-4 border-t border-slate-200 pt-2">
            {onLeaveSchool && (
              <button
                type="button"
                onClick={() => {
                  close();
                  onLeaveSchool();
                }}
                className={`${account} active:bg-slate-100`}
              >
                <Icon name="school" />
                {t('nav.leaveSchool')}
              </button>
            )}
            <button
              type="button"
              onClick={onSignOut}
              className={`${account} text-red-700 active:bg-red-50`}
            >
              <Icon name="signOut" />
              {t('nav.signOut')}
            </button>
          </div>
        </div>
      )}
    </Sheet>
  );
}

/** The phone's tab bar: the pages this role opens most, and everything else under Menu. */
export function TabBar(props: Omit<MenuProps, 'onClose'>) {
  const { t } = useTranslation();
  const { school, roles } = useSession();
  const { pathname } = useLocation();
  const tabs = useTabs(roles[0], !!school);
  const [open, setOpen] = useState(false);
  const elsewhere = !tabs.some((tab) => tab.path === pathname);

  const item = (icon: NavRoute['nav']['icon'], label: string, active: boolean) => (
    <>
      <span
        className={`flex h-8 w-14 items-center justify-center rounded-full transition-colors duration-150 ${active ? 'bg-brand-100' : ''}`}
      >
        <Icon name={icon} className="size-[1.375rem]" />
      </span>
      <span className="max-w-full truncate">{label}</span>
    </>
  );
  const style = (active: boolean) =>
    `flex h-16 w-full flex-col items-center justify-center gap-0.5 text-xs outline-offset-[-3px] ${active ? 'font-semibold text-brand-800' : 'font-medium text-slate-600'}`;

  return (
    <>
      <nav
        aria-label={t('nav.tabs')}
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <ul className="mx-auto flex max-w-xl px-1">
          {tabs.map((tab) => {
            const active = tab.path === pathname;
            return (
              <li key={tab.path} className="min-w-0 flex-1">
                <Link
                  to={tab.path}
                  aria-current={active ? 'page' : undefined}
                  // Tapping the open tab goes back to its top, as in other apps.
                  onClick={(event) => {
                    if (!active) return;
                    event.preventDefault();
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={style(active)}
                >
                  {item(tab.nav.icon, t(SHORT[tab.path] ?? tab.nav.label), active)}
                </Link>
              </li>
            );
          })}
          <li className="min-w-0 flex-1">
            <button
              type="button"
              aria-haspopup="dialog"
              aria-expanded={open}
              onClick={() => setOpen(true)}
              className={style(elsewhere)}
            >
              {item('menu', t('nav.menu'), elsewhere)}
            </button>
          </li>
        </ul>
      </nav>
      {open && <MenuSheet {...props} onClose={() => setOpen(false)} />}
    </>
  );
}
