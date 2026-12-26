# registry_client — admin web UI

Admin SPA for the session registry, described in [doc/README.md](doc/README.md).
Built with Vue 3, Vue Router, Vite, Pinia, TanStack Query and shadcn-vue
components in pure JavaScript.

## Features

- Admin access token stored in `localStorage`; checked on page load and removed
  if expired. No token => not logged in.
- `/admin` shows register / login forms when not logged in; after either
  succeeds the `check_sms_code` form opens and the returned token is stored
  and sent as a `Bearer` token with every request.
- When logged in, all days of the admin are loaded.
- Left panel: month calendar (monday-first) with prev/next month navigation.
  Loaded days are blue, past days grey, today green, the selected day has a
  ring border; today is selected by default.
- Selecting a day (or jumping months) changes the URL to `/admin/YYYY-MM-DD`
  and loads that day's sessions into the time table.
- Time table: 24 rows (00:00–23:00) with start time, limit of places and free
  places. Hours without a session show an "Add session" form (limit, default 1).
- Days that do not exist yet show a "Create day" form instead of the time table.

## API access

The SPA calls the registry API same-origin:

- development: Vite proxies `/admin/v1` and `/client/v1` to `http://localhost:8000`
- Docker: nginx in the client container proxies those paths to the `api` service

Point `VITE_API_BASE_URL` at another API origin if needed.

## Run locally

```sh
npm install
npm run dev        # http://localhost:3000 (API must run on :8000)
npm run build      # production bundle in dist/
```

## Docker

```sh
docker compose up --build   # client container on http://localhost:3000
```
