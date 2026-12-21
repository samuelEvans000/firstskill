# first skill website

React 19, Vite and React Router. Needs Node 22.12 or newer.

```
npm install
npm run dev       # http://localhost:3000
npm run build     # output in dist/
```

## Sample mode

`npm run dev` uses a sample backend that runs in the browser: no real bookings or payments. Log in as `priya@example.com` with any password. Data resets when the tab closes.

Production builds use the real backend unless `VITE_USE_MOCK=true`. Settings are in `.env.example`.

## Where things are

| Path | What |
|---|---|
| `docs/API.md` | Every backend endpoint the site needs |
| `src/config/site.js` | Address, phone, policy links. Replace the `[placeholders]` |
| `src/content/` | Home page text, form options, program icons |
| `src/api/` | Backend calls; `mock/` is the sample backend |
| `src/pages/` | One file per page; `account/` has the parent account tabs |
| `src/styles/` | `base.css` shared, `site.css` public pages, `flows.css` booking, login and account |

When hosting, send every unknown path to `index.html` so links like `/book` open directly.
