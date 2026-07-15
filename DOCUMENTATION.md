# SELECT CRM — Technical Documentation

A standalone, **integrable** CRM for SELECT by EMC: contacts, a deal pipeline
(kanban), suppliers (*fournisseurs*), a full B2B **Partenaires** module (catalogue,
commissions, quotes, commercial follow-up), client documents, admin management,
analytics, an activity audit log, and PDF / Word / Excel exports.

It is a self-contained **Next.js 14 (App Router)** app. Point it at *any*
MySQL/MariaDB database and it runs — it creates and owns only its own tables
(`users`, `system_settings`, `crm_*`, `ptn_*`, plus a minimal `activities`
support table) and never alters a host's schema.

---

## 1. Tech stack

| Layer | Choice | Notes |
| --- | --- | --- |
| Framework | Next.js `14.2.35` (App Router) | `output: 'standalone'` for containerised deploys |
| Language | TypeScript 5 (routes/libs), JSX (UI panels) | |
| Database | MySQL / MariaDB via `mariadb` `^3.4.5` | Connection pool + Opossum circuit breaker |
| Auth | NextAuth `^4.24.8` (Credentials + JWT) | bcryptjs password hashing |
| Validation | Zod `^3.23.8` | |
| UI | React 18, Tailwind CSS 3, `lucide-react` icons | |
| Exports | `jspdf` + `jspdf-autotable` (PDF), `docx` (Word), `xlsx` (Excel), `file-saver` | client-side generation |
| Resilience | `opossum` `^9` circuit breaker | wraps every pooled query |

---

## 2. High-level architecture

```
                          Browser (admin)
                               │
                  ┌────────────┴─────────────┐
                  │   middleware.ts (edge)    │  IP block · rate-limit (300/min)
                  │   route gate /crm /signin │  redirect unauth → /account/signin
                  └────────────┬─────────────┘
                               │
          ┌────────────────────┴─────────────────────┐
          │                Next.js App                │
          │                                           │
   app/crm/page.jsx                          app/api/crm/**      app/api/integrations/**
   (auth gate → panel)                       (REST, auth-checked)  (host adapters, OFF by default)
          │                                           │                     │
   components/CRMPanel.jsx                   getServerSession + isAdmin      │
   components/PartenairesPanel.jsx           ensureCrmSchema / ensurePtnSchema
          │                                           │                     │
          └─────────────────── fetch JSON ───────────┘                     │
                                                      │                     │
                                          utils/db.ts (pool + breaker) ─────┘
                                                      │
                                          MySQL / MariaDB
                                          ├─ owned:  users, system_settings, crm_*, ptn_*, activities
                                          └─ read-only host: bookings, activities, partner_requests
```

### Request lifecycle
1. **Edge** — `middleware.ts` blocks listed IPs, rate-limits unauthenticated traffic, and redirects un-/under-privileged users away from `/crm`. API routes are *not* redirected (would break JSON fetches); they self-enforce.
2. **Route handler** — `getServerSession(authOptions)` → check `isAdmin` (and `super_admin` for admin-management / audit log) → `ensureCrmSchema()` / `ensurePtnSchema()` (best-effort, idempotent) → parameterised SQL via `utils/db.ts`.
3. **DB** — every query flows through a pooled connection wrapped by a circuit breaker; mutating actions are recorded to `crm_admin_activity` via `utils/crm-log.ts` (fire-and-forget).

---

## 3. Security model

| Control | Implementation |
| --- | --- |
| Secrets required | App refuses to start in production without `NEXTAUTH_SECRET` (`authOptions.ts`). No baked-in credentials. |
| Admin seeding | Token-gated one-time `/api/bootstrap-admin` (enabled only when `ADMIN_BOOTSTRAP_TOKEN` is set; returns 404 otherwise). |
| No destructive DDL | All schema ops are `CREATE TABLE IF NOT EXISTS` / `ADD COLUMN IF NOT EXISTS`; never alters host tables. |
| Auth on every route | `getServerSession` + `isAdmin` server-side. Admin management & audit log require `super_admin`. |
| Parameterised SQL | No string interpolation of user input (DDL seed values are the only escaped literals). |
| Not indexable / framable | `X-Robots-Tag: noindex`, `X-Frame-Options: DENY`, hardening headers in `next.config.js`, `noindex` metadata. |
| Rate limiting | `middleware.ts`: 300 req/min per IP for unauthenticated traffic; `BLOCKED_IPS` hard block. |
| Session revocation | In-process revoke timestamp (`setRevokedAt`) — no per-request DB hit (avoids tripping the breaker). |
| Emergency access | Optional env-only fallback admin (`EMERGENCY_ADMIN_EMAIL` / `_PASSWORD`) for recovery. |

### Role model (`users.admin_role`)

| Role | CRM access | Admin management + audit log |
| --- | --- | --- |
| `super_admin` (or NULL legacy) | ✅ full | ✅ yes |
| `admin` | ✅ full | ❌ no |
| `dashboard_only` | ❌ blocked at middleware | ❌ no |

---

## 4. Data model

The schema splits into three groups: **core auth/support** (`utils/db.ts`),
**core CRM** (`app/api/crm/schema.ts`), and the **Partenaires module**
(`app/api/crm/partenaires/schema.ts`). All charset `utf8mb4` / `utf8mb4_unicode_ci`,
engine InnoDB.

### 4.1 Entity-relationship overview

```
                 ┌───────────────┐
                 │     users     │  (auth; admin_role drives RBAC)
                 └───────────────┘
                 ┌───────────────┐
                 │ system_settings│ (key/value)
                 └───────────────┘

  CORE CRM
  ┌────────────────────┐        ┌──────────────────────┐
  │   crm_contacts     │1──────*│ crm_client_documents │
  │  (client_code uniq)│        └──────────────────────┘
  │                    │1──────*┌──────────────────────┐
  │                    │        │   crm_interactions   │
  └─────────┬──────────┘        └──────────┬───────────┘
            │1                              │ *  (deal_id, nullable)
            │                               │
            │*                    ┌─────────┴──────────┐
  ┌─────────┴──────────┐  *────1 │     crm_deals      │ *────1 ┌───────────────────────┐
  │  (contact_id FK)   │         │ (stage_id, value,  │        │  crm_pipeline_stages  │
  └────────────────────┘         │  activity_id→acts) │        │ (name uniq, color,    │
                                 └────────────────────┘        │  sort_order)          │
                                                               └───────────────────────┘
  ┌────────────────────┐   ┌────────────────────┐   ┌────────────────────┐
  │  crm_fournisseurs  │   │ crm_admin_activity │   │     activities     │ (support;
  └────────────────────┘   │   (audit log)      │   │  joined by deals)  │  host may own)
                           └────────────────────┘   └────────────────────┘

  PARTENAIRES (ptn_*)
  ┌────────────────────┐
  │  ptn_parametres    │ (reference lookups: categorie/ville/priorite/statut/responsable)
  └────────────────────┘
  ┌────────────────────┐1───────*┌────────────────────┐
  │  ptn_partenaires   │         │   ptn_contacts     │  (CON-xxx)
  │  (PTN-xxx)         │1───────*├────────────────────┤
  │                    │         │   ptn_catalogue    │  (8 service types via discriminator + JSON attrs)
  │                    │1───────*├────────────────────┤
  │                    │         │   ptn_commissions  │  (CA / marge realised)
  │                    │1───────*└────────────────────┘
  │                    │1───────*┌────────────────────┐
  └────────────────────┘         │ ptn_suivi_commercial│ (interactions + relance)
                                 └────────────────────┘
  ┌────────────────────┐1───────*┌────────────────────┐
  │     ptn_devis      │         │  ptn_devis_lignes  │ (line items → catalogue_id)
  └────────────────────┘         └────────────────────┘
```

### 4.2 Core auth / support tables (`utils/db.ts`)

**`users`**

| Column | Type | Notes |
| --- | --- | --- |
| `id` | INT PK AI | |
| `email` | VARCHAR(255) | `UNIQUE uniq_users_email` |
| `password` | VARCHAR(255) | bcrypt hash (cost 12) |
| `name` | VARCHAR(255) NULL | |
| `is_admin` | TINYINT(1) | default 0 |
| `is_vip` | TINYINT(1) | default 0 |
| `admin_role` | VARCHAR(20) NULL | `super_admin` / `admin` / `dashboard_only` |
| `created_at` | TIMESTAMP | |

**`system_settings`** — `key_name` (PK) VARCHAR(100), `value` TEXT, `updated_at` TIMESTAMP.

**`activities`** (support, `CREATE IF NOT EXISTS` only — no-op if host owns it):
`id` VARCHAR(191) PK, `category`, `section`, `city`, `title_en`, `title_fr`, `price` DECIMAL(10,2), `vip_price` DECIMAL(10,2), `created_at`, `updated_at`. CRM deals/contacts `LEFT JOIN` it for activity context.

### 4.3 `crm_contacts` (clients & prospects)

| Column | Type | Notes |
| --- | --- | --- |
| `id` | INT PK AI | |
| `client_code` | VARCHAR(6) | `UNIQUE` — generated, alphabet excludes I/O/0/1 |
| `full_name`, `first_name`, `last_name` | VARCHAR | |
| `email` | VARCHAR(255) | `KEY idx_crm_contacts_email` |
| `phone` | VARCHAR(50) | |
| `source` | VARCHAR(50) `manual` | `KEY` — e.g. `manual`, `booking` |
| `source_id` | VARCHAR(100) NULL | external id for import dedupe |
| `status` | VARCHAR(50) `active` | `KEY` — see status enum below |
| `tags` | LONGTEXT (JSON) | |
| `is_vip` | TINYINT(1) | |
| `notes` | LONGTEXT | |
| `activity_title` / `activity_category` / `activity_section` | VARCHAR | request context |
| `guests` | INT | |
| `region`, `city` | VARCHAR(100) | |
| `wanted_date`, `wanted_end_date` | DATE | |
| `time_slot` | VARCHAR(50) | |
| `booking_data` | LONGTEXT (JSON) | raw imported booking payload |
| `created_at`, `updated_at` | TIMESTAMP | |

**Contact statuses** (`CRM_CONTACT_STATUSES`): `pending_confirmation`, `active`, `inactive`, `refused`, `vip`, `cancelled`.

### 4.4 `crm_client_documents`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | INT PK AI | |
| `contact_id` | INT | `KEY idx_cdocs_contact_id` |
| `name` | VARCHAR(255) | |
| `file_name`, `file_type` | VARCHAR | |
| `file_size` | INT | |
| `file_data` | LONGTEXT | **base64**, ~6 MB raw cap enforced in upload route |
| `uploaded_by` | VARCHAR(255) | |
| `created_at` | TIMESTAMP | |

> ⚠️ Known characteristic: files are stored as base64 in-row. For large-file workloads, swap `file_data` for object storage.

### 4.5 `crm_pipeline_stages` & `crm_deals`

**`crm_pipeline_stages`** — `id` PK, `name` VARCHAR(100) `UNIQUE uniq_stage_name`, `color` VARCHAR(50) (`#6B7280` default), `sort_order` INT, `created_at`.

Default seeded stages:

| Order | Name | Color |
| --- | --- | --- |
| 1 | Nouvelle Demande | `#3B82F6` |
| 2 | Qualifié | `#8B5CF6` |
| 3 | Proposition | `#F59E0B` |
| 4 | Réservé | `#10B981` |
| 5 | Terminé | `#6366F1` |
| 6 | Annulé | `#EF4444` |

**`crm_deals`**

| Column | Type | Notes |
| --- | --- | --- |
| `id` | INT PK AI | |
| `contact_id` | INT NULL | `KEY` → `crm_contacts` |
| `title` | VARCHAR(255) | |
| `stage_id` | INT default 1 | `KEY` → `crm_pipeline_stages` |
| `value` | DECIMAL(10,2) NULL | |
| `activity_id` | VARCHAR(191) NULL | → `activities.id` |
| `priority` | VARCHAR(20) `medium` | |
| `notes` | LONGTEXT | |
| `sort_order` | INT | kanban ordering |
| `created_at`, `updated_at` | TIMESTAMP | |

### 4.6 `crm_interactions`

`id` PK, `contact_id` INT (`KEY`), `deal_id` INT NULL (`KEY`), `type` VARCHAR(20) `note`, `content` LONGTEXT, `created_at`.

### 4.7 `crm_fournisseurs` (suppliers)

`id` PK, `name`, `contact_name`, `email`, `phone`, `address` TEXT, `city`, `category`, `notes` TEXT, `status` VARCHAR(50) `active` (`KEY`), `created_at`, `updated_at`.

### 4.8 `crm_admin_activity` (audit log)

`id` PK, `admin_id` INT (`KEY`), `admin_email`, `admin_name`, `action` VARCHAR(100), `entity_type`, `entity_id`, `entity_name`, `details` LONGTEXT (JSON), `created_at` (`KEY`). Written fire-and-forget by `logCrmActivity()`.

### 4.9 Partenaires module (`ptn_*`)

Self-contained B2B partner relationship module. IDs `PTN-xxx` / `CON-xxx` are
generated server-side, zero-padded to 3 digits, allocated inside a transaction.
Currency **MAD**, dates **DD/MM/YYYY**, TVA **20%**.

**`ptn_parametres`** (reference lookups) — `id` PK, `type` VARCHAR(40), `value` VARCHAR(120), `label`, `code`, `sort_order`; `UNIQUE(type,value)`. Seeded from `lib/partenaires.ts`.

**`ptn_partenaires`** (hub)

| Column | Type | Notes |
| --- | --- | --- |
| `id` | VARCHAR(16) PK | `PTN-xxx` |
| `nom_commercial` | VARCHAR(255) | |
| `categorie` | VARCHAR(60) | `KEY` (see categories below) |
| `sous_categorie` | VARCHAR(120) | |
| `ville` | VARCHAR(60) | `KEY` |
| `adresse` | TEXT | |
| `priorite` | VARCHAR(10) | P1 / P2 / P3 |
| `statut` | VARCHAR(40) `En discussion` | `KEY` |
| `commission_standard` | DECIMAL(6,2) | |
| `contrat_signe` | TINYINT(1) | |
| `date_signature`, `date_expiration` | DATE | |
| `responsable_emc` | VARCHAR(120) | |
| `dernier_contact`, `prochaine_relance` | DATE | drives Santé Compte |
| `site_web`, `instagram`, `google_maps` | VARCHAR | |
| `tags`, `notes` | LONGTEXT | |
| `created_at`, `updated_at` | TIMESTAMP | |

**`ptn_contacts`** — `id` VARCHAR(16) PK (`CON-xxx`), `partenaire_id` (`KEY`), `nom`, `fonction`, `telephone`, `whatsapp` TINYINT, `email`, `langues`, `contact_principal` TINYINT, `notes`, timestamps.

**`ptn_catalogue`** — one table for 8 service types via `type_service` discriminator + JSON `attributs`:
`id` PK, `code` VARCHAR(320), `partenaire_id` (`KEY`), `type_service` VARCHAR(60) (`KEY`), `designation`, `prix_public` DECIMAL(12,2), `prix_emc` DECIMAL(12,2), `conditions` TEXT, `attributs` LONGTEXT (JSON, per-type fields), timestamps.

**`ptn_commissions`** — `id` PK, `date` DATE (`KEY`), `partenaire_id` (`KEY`), `service`, `prix_achat`, `prix_vente` DECIMAL(12,2), `statut_paiement` VARCHAR(10) `Dû`, `created_at`.

**`ptn_suivi_commercial`** — `id` PK, `date_action` DATE, `partenaire_id` (`KEY`), `type_interaction`, `compte_rendu` TEXT, `responsable_emc`, `date_relance` DATE (`KEY`), `created_at`.

**`ptn_devis`** (header) — `id` PK, `date_devis` DATE (`KEY`), `client_evenement`, timestamps.
**`ptn_devis_lignes`** (lines) — `id` PK, `devis_id` (`KEY`), `catalogue_id` NULL, `categorie_service`, `fournisseur`, `designation_produit`, `quantite` INT default 1, `prix_u_achat`, `prix_u_vente` DECIMAL(12,2), `sort_order`.

### 4.10 Partenaires reference data (`lib/partenaires.ts`)

| Set | Values |
| --- | --- |
| Catégories (→ ID code) | Hébergement (HEB), Transport (TR), Activités (AC), Restauration (RS), Musique & Animation (DJ), Photo & Vidéo (PH), Bien-être (SP), Lieux Événementiels (LE) |
| Villes (→ code) | Marrakech (MAR), Agafay (AGA), Essaouira (ESS), Casablanca (CAS), Rabat (RAB), Tanger (TAN), Fes (FES), Ouarzazate (OUA) |
| Priorités | P1 ★★★ Ultra VIP · P2 ★★ Premium · P3 ★ Standard |
| Statuts | En discussion · Actif · Suspendu · Contrat Expiré |
| Responsables | Sami · Elena · Youssef · Chloé |
| Types interaction | Réunion · Appel · Email · WhatsApp · Visite · Autre |
| Statuts paiement | Dû · Payé |

### 4.11 Computed fields (never stored — derived on read)

| Function | Formula | Guards |
| --- | --- | --- |
| `computeCommission(public, emc)` | `(1 − emc/public) × 100` % | returns `null` if public is 0/null (no ÷0 / #REF!) |
| `computeMarge(achat, vente)` | `vente − achat`, plus `% = marge/vente` | % is 0 when vente is 0 |
| `computeSanteCompte(relance)` | `''` if empty · `retard` 🚨 if `< today` · `ok` ✅ otherwise | |
| `computeDevisLine(q, achat, vente)` | `sous_total = q×vente`, `marge = (vente−achat)×q` | |
| `computeDevisTotals(lines)` | sums HT + marge; `tva = HT×0.20`; `ttc = HT+tva` | |

---

## 5. API surface

All under `app/api`. Every CRM route is auth-checked (`isAdmin`); admin & audit
routes require `super_admin`. `[id]` = path parameter.

### 5.1 Auth & bootstrap

| Method | Path | Purpose |
| --- | --- | --- |
| `*` | `/api/auth/[...nextauth]` | NextAuth (Credentials, JWT sessions) |
| `GET` / `POST` | `/api/bootstrap-admin` | Token-gated first-admin seeding (env-driven or caller-supplied) |
| `POST` | `/api/crm/auth` | CRM-scoped auth helper |
| `POST` | `/api/crm/revoke-sessions` | Super-admin: invalidate active admin sessions (in-process) |

### 5.2 Core CRM

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` `POST` | `/api/crm/contacts` | List (filters: `search`, `source`, `vip`; limit 500) / create (auto `client_code`) |
| `GET` `PATCH` `DELETE` | `/api/crm/contacts/[id]` | Read / update / delete a contact |
| `GET` `POST` | `/api/crm/contacts/[id]/documents` | List / upload documents (base64, ~6 MB cap) |
| `DELETE` `PATCH` | `/api/crm/contacts/[id]/documents` | Delete / rename a document |
| `GET` `POST` | `/api/crm/contacts/[id]/interactions` | List / add interactions (notes, calls…) |
| `GET` `POST` | `/api/crm/deals` | List (kanban) / create deal |
| `PATCH` `DELETE` | `/api/crm/deals/[id]` | Move stage / reorder / update / delete |
| `GET` | `/api/crm/stages` | Pipeline stage list |
| `GET` `POST` | `/api/crm/fournisseurs` | List / create supplier |
| `PATCH` `DELETE` | `/api/crm/fournisseurs/[id]` | Update / delete supplier |
| `GET` | `/api/crm/analytics` | KPI aggregates (see §5.5) |
| `GET` | `/api/crm/admin-activity` | Audit log (**super_admin**) |
| `GET` `POST` | `/api/crm/admins` | List / create admin (**super_admin**) |
| `PATCH` `DELETE` | `/api/crm/admins/[id]` | Update role/password / demote admin (**super_admin**; can't delete self) |
| `POST` | `/api/crm/sync` | Import host `bookings` → contacts (gated by `CRM_ENABLE_BOOKING_SYNC`) |

### 5.3 Partenaires module

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` `POST` | `/api/crm/partenaires` | List / create partner (`PTN-xxx`) |
| `GET` `PATCH` `DELETE` | `/api/crm/partenaires/[id]` | Partner detail / update / delete |
| `GET` `POST` | `/api/crm/partenaires/contacts` | Partner contacts (`CON-xxx`) |
| `PATCH` `DELETE` | `/api/crm/partenaires/contacts/[id]` | |
| `GET` `POST` | `/api/crm/partenaires/catalogue` | Catalogue items (8 service types) |
| `PATCH` `DELETE` | `/api/crm/partenaires/catalogue/[id]` | |
| `GET` `POST` | `/api/crm/partenaires/commissions` | Commission rows |
| `PATCH` `DELETE` | `/api/crm/partenaires/commissions/[id]` | |
| `GET` `POST` | `/api/crm/partenaires/devis` | Quotes (header + lines) |
| `GET` `PATCH` `DELETE` | `/api/crm/partenaires/devis/[id]` | |
| `GET` `POST` | `/api/crm/partenaires/suivi` | Commercial follow-up + relances |
| `PATCH` `DELETE` | `/api/crm/partenaires/suivi/[id]` | |
| `GET` | `/api/crm/partenaires/dashboard` | Live partner KPIs (see §5.5) |
| `GET` | `/api/crm/partenaires/parametres` | Reference lookups for dropdowns |

### 5.4 Optional host integrations (OFF by default)

| Method | Path | Flag | Behaviour when off |
| --- | --- | --- | --- |
| `GET` | `/api/integrations/bookings` | `CRM_ENABLE_ACTIVITIES` | `{ disabled: true }`, empty |
| `GET` | `/api/integrations/activities` | `CRM_ENABLE_ACTIVITIES` | `{ disabled: true }`, empty |
| `GET` `POST` `PATCH` `DELETE` | `/api/integrations/partners` | `CRM_ENABLE_PARTNERS` | `{ disabled: true }`, empty |

### 5.5 Analytics payloads

**`/api/crm/analytics`** returns: `totalContacts`, `totalDeals`,
`totalPipelineValue`, `dealsByStage[]`, `dealsMonthly[]` (last 12 months),
`valueByStage[]`, `recentDeals[]` (5), `topActivities[]` (5). Each aggregate is
wrapped in `safeQuery` → falls back to `[]` so one failing query never 500s the dashboard.

**`/api/crm/partenaires/dashboard`** returns: `total_partenaires`,
`partenaires_actifs`, `prospects_discussion`, `chiffre_affaires_global`,
`marge_totale`, `taux_marge_moyen` (÷0-guarded), `relances_en_retard`,
`par_categorie[]`, `par_ville[]`, `top_partenaires[]` (top 5 by CA).

---

## 6. UI structure

Two client panels render the whole app: `components/CRMPanel.jsx` (~4,600 lines)
and `components/PartenairesPanel.jsx` (~1,300 lines), mounted from
`app/crm/page.jsx` behind the auth gate.

Top-level navigation (`SECTION_ORDER`):

| Section | Sub-views | Notes |
| --- | --- | --- |
| **Dashboard** | — | analytics overview (no sidebar) |
| **Prospects** | En attente · Archive | default sub: `pending` |
| **Clients** | Tous les clients · Clients VIP | |
| **Factures** | Factures & Devis · Statistiques | |
| **Demandes** | Pipeline Kanban | drag-and-drop deals |
| **Fournisseurs** | Tous les fournisseurs | |
| **Partenaires** | Partenaires · Contacts · Catalogue · Commissions · Devis · Suivi Commercial · Dashboard | the `ptn_*` module |
| **Calendrier** | Vue mensuelle | |
| **Activité équipe** | Journal d'activité | **super_admin only** (audit log) |
| **Gestion admins** | Utilisateurs · Sessions | **super_admin only** |

Exports (PDF / Word / Excel) are generated client-side via `jspdf`, `docx`,
`xlsx`, branded with `NEXT_PUBLIC_CRM_BRAND`.

---

## 7. Database resilience (`utils/db.ts`)

| Mechanism | Setting |
| --- | --- |
| Pool size | `connectionLimit: 40`, `minimumIdle: 3` (tuned for Hostinger shared hosting ~50 conn cap) |
| Idle / lifecycle | `idleTimeout: 60s`, `resetAfterUse: true` (rolls back uncommitted txns) |
| Statement timeout | `SET SESSION max_statement_time = 10` (server-side, seconds) |
| Connect/acquire | `connectTimeout: 5s`, `acquireTimeout: 8s` |
| Circuit breaker | `timeout: 9s`, `errorThresholdPercentage: 70`, `resetTimeout: 15s` |
| Breaker bypass | `queryDirect()` for health checks (so `SELECT 1` isn't blocked by an open breaker) |
| Column introspection | `getTableColumns` / `hasColumn` / `pickColumns` cache `INFORMATION_SCHEMA` lookups (used to adapt to host table shapes in `sync`) |

Helpers: `query`, `queryRows`, `queryOne`, `queryDirect`, `withTransaction`,
`parseJsonValue`, `buildInClause`, `getDbEnvStatus`, `serializeDbError`.

---

## 8. Configuration reference

### Required
| Var | Purpose |
| --- | --- |
| `DATABASE_URL` *(or `MYSQL_HOST/PORT/DATABASE/USER/PASSWORD`)* | DB connection (`mysql://` / `mariadb://`) |
| `NEXTAUTH_SECRET` | Session token signing — **app won't start in prod without it** |
| `NEXTAUTH_URL` | Public URL for NextAuth callbacks |

### Optional
| Var | Purpose |
| --- | --- |
| `MYSQL_SSL` | `true` to require TLS to DB |
| `ADMIN_BOOTSTRAP_TOKEN` | Enables the one-time seeding endpoint |
| `SEED_ADMIN_EMAIL` / `_PASSWORD` / `_NAME` | Env-driven first super-admin |
| `EMERGENCY_ADMIN_EMAIL` / `_PASSWORD` | Env-only recovery login |
| `NEXT_PUBLIC_CRM_BRAND` | Header + export branding (default `CRM`) |
| `CRM_ENABLE_BOOKING_SYNC` | Enable `bookings` → contacts import |
| `CRM_ENABLE_ACTIVITIES` | Enable Bookings + Activities host views |
| `CRM_ENABLE_PARTNERS` | Enable `partner_requests` applications screen |
| `BLOCKED_IPS` | Comma-separated edge IP block list |

---

## 9. Operations

```bash
# Develop
npm install
cp .env.example .env.local        # set DATABASE_URL + NEXTAUTH_SECRET
npm run dev                        # http://localhost:3000

# Seed first admin (token-gated)
export ADMIN_BOOTSTRAP_TOKEN=...   # then either:
curl -X POST localhost:3000/api/bootstrap-admin \
  -H "Authorization: Bearer $ADMIN_BOOTSTRAP_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"strong-pass","name":"Admin"}'
# or seed-from-env:
curl "localhost:3000/api/bootstrap-admin?token=$ADMIN_BOOTSTRAP_TOKEN"
# then UNSET ADMIN_BOOTSTRAP_TOKEN to disable the endpoint

# Build & run (standalone output)
npm run build
npm start
```

Schema is created automatically on first DB access (`ensureCrmSchema` /
`ensurePtnSchema` / `ensureDbSchema`) — idempotent and best-effort, so a request
never fails because a migration didn't run.

---

## 10. File map

| Path | Responsibility |
| --- | --- |
| `middleware.ts` | Edge gate: IP block, rate-limit, `/crm` auth redirect |
| `app/crm/page.jsx` | CRM entry (auth gate → panel) |
| `app/account/signin/page.jsx` | Admin login |
| `app/api/auth/[...nextauth]/authOptions.ts` | NextAuth config, roles, revocation, emergency admin |
| `app/api/crm/schema.ts` | Core CRM DDL + `client_code` generator |
| `app/api/crm/partenaires/schema.ts` | `ptn_*` DDL + `PTN/CON` id generation + seed |
| `app/api/crm/**` | All CRM REST endpoints |
| `app/api/integrations/**` | Optional host adapters (off by default) |
| `components/CRMPanel.jsx` | Full core CRM UI |
| `components/PartenairesPanel.jsx` | Partenaires module UI |
| `lib/config.ts` | Brand name + integration toggles |
| `lib/partenaires.ts` | Reference data + computed-field helpers (shared client/server) |
| `utils/db.ts` | MySQL/MariaDB pool + circuit breaker + introspection |
| `utils/crm-log.ts` | Audit-log writer |
```
