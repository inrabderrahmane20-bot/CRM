# CRM

A self-contained, integrable CRM panel for MySQL/MariaDB systems.

Features:
- Contacts, prospects, and client lifecycle management
- Deal pipeline / Kanban stages + quote/invoice tracking
- Suppliers (*fournisseurs*) and a commercial *Partenaires* module
- Client documents with upload/download support
- Analytics dashboard and activity audit log
- PDF, Word, and Excel exports
- Optional host-system integrations for booking, activity, and partner data

The app is built with Next.js 14 (App Router) and runs against **any** MySQL or
MariaDB database. It creates and owns only its own tables and never alters the
host schema, so it can be dropped alongside an existing system.

---

## Quick start

```bash
npm install
cp .env.example .env.local
# edit .env.local and set DATABASE_URL + NEXTAUTH_SECRET
npm run dev
```

Then visit `http://localhost:3000/crm`.

### Required setup

1. Generate a strong session secret:
   `openssl rand -base64 32`
2. Set `DATABASE_URL` (or the `MYSQL_*` variables) to point at your MySQL/MariaDB
   database.
3. Seed the first admin user (see below).
4. Sign in at `/account/signin` and use the CRM.

### Seed the first admin

Enable the one-time bootstrap endpoint by setting `ADMIN_BOOTSTRAP_TOKEN` in your
environment.

Option A — supply credentials in the request:

```bash
curl -X POST http://localhost:3000/api/bootstrap-admin \
  -H "Authorization: Bearer $ADMIN_BOOTSTRAP_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"a-strong-password","name":"Admin"}'
```

Option B — seed from environment variables:

```bash
export SEED_ADMIN_EMAIL="admin@example.com"
export SEED_ADMIN_PASSWORD="a-strong-password"
export SEED_ADMIN_NAME="Super Admin"
curl "http://localhost:3000/api/bootstrap-admin?token=$ADMIN_BOOTSTRAP_TOKEN"
```

After seeding, unset `ADMIN_BOOTSTRAP_TOKEN` to disable the endpoint.

### Emergency admin fallback

For recovery-only access, optionally set:
- `EMERGENCY_ADMIN_EMAIL`
- `EMERGENCY_ADMIN_PASSWORD`

If configured, those credentials can sign in even when the database auth layer is
not yet available.

---

## Environment variables

### Required

- `DATABASE_URL` or the alternative set of `MYSQL_HOST`, `MYSQL_PORT`,
  `MYSQL_DATABASE`, `MYSQL_USER`, `MYSQL_PASSWORD`
- `NEXTAUTH_SECRET`
- `NEXTAUTH_URL`

### Optional

- `NEXT_PUBLIC_CRM_BRAND` — display name used in the panel header and export
  footers
- `ADMIN_BOOTSTRAP_TOKEN` — enables the one-time `/api/bootstrap-admin`
  endpoint
- `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SEED_ADMIN_NAME`
- `EMERGENCY_ADMIN_EMAIL`, `EMERGENCY_ADMIN_PASSWORD`
- `CRM_ENABLE_BOOKING_SYNC` — enable contact import from a host `bookings`
  table
- `CRM_ENABLE_ACTIVITIES` — enable read-only Bookings + Activities views from a
  host `bookings`/`activities` table
- `CRM_ENABLE_PARTNERS` — enable the partner application module and public partner
  request form
- `BLOCKED_IPS` — comma-separated list of IP addresses to hard-block at the edge

### Database SSL

- `MYSQL_SSL=true` can be set to require TLS when using discrete `MYSQL_*`
  variables.

---

## Optional host integration notes

The CRM can be run standalone. When the optional integration flags are enabled,
it will read host-system tables through adapters in `app/api/integrations/` and
`app/api/crm/sync/route.ts`.

| Env flag                  | Effect                                                                 |
| ------------------------- | ---------------------------------------------------------------------- |
| `CRM_ENABLE_BOOKING_SYNC` | import host `bookings` rows into CRM contacts                          |
| `CRM_ENABLE_ACTIVITIES`   | read host `bookings` / `activities` for Bookings + Activities views    |
| `CRM_ENABLE_PARTNERS`     | enable the partner application module and `partner_requests` adapter    |

If a flag is disabled, the related endpoint returns `disabled: true` and the
UI shows a clean "not configured" state.

---

## Build & production

```bash
npm run build
npm start
```

- `next.config.js` is configured with `output: 'standalone'`.
- After build, the standalone bundle is available under `.next/standalone`.

---

## Security notes

- Secrets are required and never hardcoded.
- The app refuses to start in production without `NEXTAUTH_SECRET`.
- Admin creation is token-gated and/or env-driven; there are no baked-in admin
  credentials.
- The CRM auto-creates its own schema using safe `CREATE TABLE IF NOT EXISTS`
  / `ADD COLUMN IF NOT EXISTS` logic and does not migrate or alter host tables.
- API routes are protected with server-side auth checks (`getServerSession` and
  `isAdmin`).
- Admin management and the audit log require the `super_admin` role.
- SQL queries are parameterised; user input is never interpolated directly.
- The app is hardened against indexing and framing via security headers in
  `next.config.js`.
- `middleware.ts` provides unauthenticated rate limiting and optional IP blocking.
- Files are stored in base64 inside `crm_client_documents.file_data` and are capped
  at ~6 MB raw per file.

### Important note

The current source contains a temporary development auth bypass in
`app/crm/page.jsx` and `middleware.ts` (`CRM_AUTH_BYPASS = true`). Disable this
before deploying to production.

---

## Project layout

```
app/
  crm/page.jsx                  # CRM entry page (auth gate → panel)
  account/signin/page.jsx       # admin login
  api/auth/[...nextauth]/       # NextAuth credentials + JWT session config
  api/bootstrap-admin/          # token-gated admin seeding
  api/crm/                      # CRM endpoints and schema bootstrap
  api/integrations/             # optional host adapters (disabled by default)
components/CRMPanel.jsx         # the full CRM UI panel
lib/config.ts                   # brand name and integration toggles
utils/db.ts                     # MySQL/MariaDB pool + circuit breaker
utils/crm-log.ts                # admin activity audit logger
```

For full technical reference, see `DOCUMENTATION.md`.
