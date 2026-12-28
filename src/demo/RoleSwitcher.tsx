import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { matchPath, useLocation, useNavigate } from 'react-router';
import { features } from '@/app/features';
import { Icon } from '@/components/Icon';
import { Sheet } from '@/components/Sheet';
import { canAccess, useSession, useSessionContext } from '@/lib/session';
import { accounts } from './accounts';
import { find, open } from './store';

const shown = accounts.slice(0, 7);
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** Whether this person can use the page that is open now, so a switch can stay on it. */
async function canStay(file: string, pathname: string) {
  const state = await open(file);
  for (const route of features.flatMap((feature) => feature.routes)) {
    const match = matchPath(route.path, pathname);
    if (!match) continue;
    if (!canAccess(state.session, route)) return false;
    return !match.params.id || !!find(state, '/students/', match.params.id);
  }
  return false;
}

/** One click to see the school as someone else. Alt+1 to Alt+7 do the same from the keyboard. */
export function RoleSwitcher() {
  const { t } = useTranslation();
  const [choosing, setChoosing] = useState(false);
  const { user, roles } = useSession();
  const { login } = useSessionContext();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [going, setGoing] = useState<string | null>(null);
  const busy = useRef(false);

  const go = async (email: string) => {
    const account = shown.find((item) => item.email === email);
    if (!account || busy.current || email === user.email) return;
    busy.current = true;
    setGoing(email);
    try {
      const target = (await canStay(account.file, pathname)) ? pathname : '/';
      const change = async () => {
        setChoosing(false);
        await navigate(target, { replace: target === pathname });
        await login(email, 'demo');
        // Lets the new page draw before the browser fades to it.
        await wait(60);
      };
      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (document.startViewTransition && !still)
        await document.startViewTransition(change).updateCallbackDone;
      else await change();
    } finally {
      busy.current = false;
      setGoing(null);
    }
  };

  const latest = useRef(go);
  useEffect(() => {
    latest.current = go;
  });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const number = /^Digit([1-7])$/.exec(event.code)?.[1];
      if (!event.altKey || event.ctrlKey || event.metaKey || !number) return;
      event.preventDefault();
      void latest.current(shown[Number(number) - 1]!.email);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const current = going ?? user.email;
  return (
    <>
      <div
        role="group"
        aria-label={t('demo.viewAs')}
        className="hidden items-center gap-1 rounded-xl bg-slate-100 p-1 xl:flex"
      >
        {shown.map(({ email, role, file }, index) => {
          const active = email === current;
          return (
            <button
              key={email}
              type="button"
              data-house={role}
              aria-pressed={active}
              title={t('demo.switchHint', { role: t(`role.${role}`), number: index + 1 })}
              // Loaded on the way to the click, so the switch itself is instant.
              onPointerEnter={() => void open(file)}
              onFocus={() => void open(file)}
              onClick={() => void go(email)}
              className={`flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors duration-100 ${active ? 'bg-white text-brand-800 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
              <span
                aria-hidden="true"
                className={`h-3.5 w-2.5 rounded-r-sm rounded-l-[1px] ${active ? 'bg-brand-600' : 'bg-brand-300'}`}
              />
              {t(`demo.short.${role}`)}
            </button>
          );
        })}
      </div>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={t('demo.viewingAs', { role: t(`role.${roles[0]}`) })}
        onClick={() => {
          setChoosing(true);
          for (const { file } of shown) void open(file);
        }}
        className="group flex min-h-11 shrink-0 items-center xl:hidden"
      >
        <span className="flex min-h-9 items-center gap-1.5 rounded-full bg-brand-100 pr-2 pl-3 text-sm font-semibold text-brand-900 group-active:bg-brand-200">
          {t(`demo.short.${roles[0]}`)}
          <Icon name="down" className="size-4" />
        </span>
      </button>
      {choosing && (
        <Sheet title={t('demo.viewAs')} onClose={() => setChoosing(false)}>
          <ul className="flex flex-col">
            {shown.map(({ email, role }) => {
              const active = email === user.email;
              return (
                <li key={email} data-house={role}>
                  <button
                    type="button"
                    aria-pressed={active}
                    aria-busy={email === going}
                    onClick={() => (active ? setChoosing(false) : void go(email))}
                    className={`flex min-h-16 w-full items-center gap-4 rounded-2xl px-2 text-left active:bg-brand-100 ${active || email === going ? 'bg-brand-50' : ''}`}
                  >
                    <span
                      aria-hidden="true"
                      className="h-11 w-8 shrink-0 rounded-l-xs rounded-r-md border-l-[5px] border-brand-300 bg-brand-100 p-1.5"
                    >
                      <span className="block h-2.5 rounded-[2px] bg-white" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{t(`demo.short.${role}`)}</span>
                      <span className="block text-sm text-slate-600">{t(`demo.book.${role}`)}</span>
                    </span>
                    {active && <Icon name="check" className="size-5 text-brand-700" />}
                  </button>
                </li>
              );
            })}
          </ul>
        </Sheet>
      )}
    </>
  );
}
