import { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { matchPath, useLocation, useNavigate } from 'react-router';
import { features } from '@/app/features';
import { inputClass } from '@/components/fields';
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
  const id = useId();
  const { user } = useSession();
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
              className={`flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors duration-100 ${active ? 'bg-brand-700 text-white' : 'text-slate-700 hover:bg-white hover:text-slate-900'}`}
            >
              <span
                aria-hidden="true"
                className={`h-3.5 w-2.5 rounded-r-sm rounded-l-[1px] ${active ? 'bg-white' : 'bg-brand-700'}`}
              />
              {t(`demo.short.${role}`)}
            </button>
          );
        })}
      </div>
      <div className="min-w-0 xl:hidden">
        <label htmlFor={id} className="sr-only">
          {t('demo.viewAs')}
        </label>
        <select
          id={id}
          value={shown.some(({ email }) => email === current) ? current : ''}
          onChange={(event) => void go(event.target.value)}
          className={`${inputClass} font-medium text-brand-800`}
        >
          <option value="" hidden>
            {t('demo.viewAs')}
          </option>
          {shown.map(({ email, role }) => (
            <option key={email} value={email}>
              {t(`demo.short.${role}`)}
            </option>
          ))}
        </select>
      </div>
    </>
  );
}
