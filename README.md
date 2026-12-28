# Demo site

The school app as a static site, for showing to clients. It has every screen and needs no backend or
database: `src/demo/` answers the app's API calls inside the browser, from data recorded off the
fictional demo schools.

## Run it

```bash
npm ci
npm run dev      # http://localhost:5180
```

## Put it on Vercel

Import the repository in Vercel and set **Root Directory** to `demo`. The rest is read from
`vercel.json`. No environment variables are needed. Or, from this folder: `npx vercel --prod`.

## What to know before a pitch

- Visitors pick a role on the sign-in page. Any password works, because nothing here is private.
- Switch role with the buttons at the top, or Alt+1 to Alt+7. You stay on the same page if that role
  may see it. On phones and tablets, tap the role's name in the title bar.
- On phones it works like an app: tabs at the bottom for what each role opens most (`src/app/menu.ts`),
  and every other page under Menu. "Add to Home Screen" in the phone's browser opens it full screen.
- Changes work and stay until the page is reloaded. Notices, events, homework, leave requests,
  payments, invoices and attendance also reach the other roles in the same school. Other changes are
  seen only by the role that made them.
- The demo's "today" is the day the data was recorded (`src/demo/data/meta.json`).
- PDFs are the backend's own. New records and other months have none, and the demo says so.
- Publishing results, promoting students, importing students and issuing certificates are left out,
  and say so.

## Record the data again

Do this to move "today" forward, or after the backend's data changes. Use a separate database with
only `seed_demo` in it. **Everything recorded becomes public**, so never use real records.

```bash
# In the project's main folder
docker compose up -d db redis
docker compose exec db createdb -U school demo_snapshot
docker compose run -d --rm --name demo-snapshot -p 127.0.0.1:8020:8000 \
  -e REDIS_URL=redis://redis:6379/5 -e CELERY_BROKER_URL=redis://redis:6379/5 \
  -e THROTTLE_LOGIN_EMAIL=100/min backend sh -c 'export DATABASE_URL="${DATABASE_URL%/*}/demo_snapshot"
    python manage.py migrate && python manage.py seed_demo && python manage.py runserver 0.0.0.0:8000'

cd demo && npm run record     # about a minute, once the backend answers on port 8020

docker stop demo-snapshot
docker compose exec db dropdb -U school demo_snapshot
```

## How it differs from the app

This began as a copy of `frontend/`, and has its own look: a colour per role (`src/index.css`,
`src/app/house.ts`), the exercise book on the dashboard and sign-in page (`src/components/BookCover.tsx`),
the app layout on phones (`src/app/MobileNav.tsx`, `src/components/Sheet.tsx`), and restyled shared
components. Many pages under `src/features/` have small layout changes too, so compare before copying
one over again. Don't overwrite `src/demo/`, `src/app/`, `src/components/`, `src/lib/api.ts` or
`src/index.css`.
# school
