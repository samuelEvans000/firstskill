# first skill website

React 19, Vite and React Router. Needs Node 22.12 or newer.

```
npm install
npm run dev       # http://localhost:3000
npm run build     # output in dist/
```

## Backend

Payments, booked sessions and account pages come from the backend described in `docs/API.md`. Point the site at it with `VITE_API_URL` or, in development, `API_PROXY_TARGET` in `.env.local`. Until then those sections show an error.

Packages, psychologists and their available times come from the Supabase tables `packages` and `psychologists` instead.

## Login

Supabase Auth handles signup, login, Google and passwords. Setup steps are in `docs/SUPABASE.md`. Until its two keys are in `.env.local`, the public pages work but nobody can log in.

## Where things are

| Path | What |
|---|---|
| `docs/API.md` | Every backend endpoint the site needs |
| `docs/SUPABASE.md` | Login setup: database, keys, emails, Google |
| `supabase/` | Database migration and email templates |
| `src/auth/` | Login state and everything sent to Supabase |
| `src/config/site.js` | Address, phone, policy links. Fill in the empty ones |
| `src/content/` | Home page text, programs, form options |
| `src/api/` | Backend calls |
| `src/pages/` | One file per page; `account/` has the parent account tabs |
| `src/styles/` | `base.css` shared, `site.css` public pages, `flows.css` booking, login and account |

When hosting, send every unknown path to `index.html` so links like `/book` open directly.
