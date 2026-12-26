# registry_api

HTTP API for the session registry, built with [fastify](https://fastify.dev/) and [pg-promise](https://github.com/vhf/node-pg-promise).

The two APIs from `doc/api.txt` are registered separately on the same server:

- **Admin API** — `src/api/admin.js`, mounted at `/admin/v1`
- **Client API** — `src/api/client.js`, mounted at `/client/v1`

Each API has its own DB repository module:

- **Admin repository** — `src/repositories/adminRepo.js`
- **Client repository** — `src/repositories/clientRepo.js`

## Layout

```
registry_api/
├── Dockerfile
├── package.json
└── src/
    ├── index.js            # entry point: builds the fastify app, error handler
    ├── config.js           # env config (PORT, DATABASE_URL, TOKEN_SECRET)
    ├── db.js               # shared pg-promise pool
    ├── auth.js             # bearer tokens + SMS code derivation
    ├── errors.js           # ApiError (HTTP status carrying error)
    ├── api/
    │   ├── admin.js        # /admin/v1 plugin
    │   └── client.js       # /client/v1 plugin
    └── repositories/
        ├── adminRepo.js    # DB queries for the admin API
        └── clientRepo.js   # DB queries for the client API
```

## Configuration

| Env var         | Default                                              | Purpose                |
| --------------- | ---------------------------------------------------- | ---------------------- |
| `PORT`          | `8000`                                               | HTTP listen port       |
| `DATABASE_URL`  | `postgresql://registry:registry@db:5432/registry`   | Postgres DSN (shared with `db` / `db-migrate` in docker-compose) |
| `TOKEN_SECRET`  | dev default                                          | HMAC secret for bearer tokens and SMS codes |

## Run locally

```sh
npm install
npm start
```

## Run with docker compose

The `api` service is already wired up in the root `docker-compose.yml`:

```sh
docker compose up --build
```

## Auth flow

1. `POST /register` → creates the user, returns `{ id }`.
2. `POST /login` → finds the user by phone, issues an SMS code (logged; sent via an SMS provider in production), returns `{ id }`.
3. `POST /check_sms_code` → verifies the code, confirms the user, returns `{ token }`.
4. All other endpoints require `Authorization: Bearer <token>`.

> Note: the DB schema stores `sms_code` only as a status flag (`new` / `confirmed`), so codes are derived from the user id for verification. In production, store real per-session codes and send them via an SMS provider.
