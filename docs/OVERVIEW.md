# Tekton ECA: system overview

Read this first. It describes how the system is put together today. Other docs cover details:

| Doc | Use it for |
| --- | --- |
| [PROJECT-FLOW.md](PROJECT-FLOW.md) | Business workflow, roles and approvals, dashboard purpose |
| [BACKEND.md](BACKEND.md) | Data model reference, derived values, access matrix (planned REST shape; see its note) |
| [SUPABASE-SETUP.md](SUPABASE-SETUP.md) | Creating and connecting the Supabase project, first Admin, checks |
| [DEPLOYMENT.md](DEPLOYMENT.md) | Building and uploading the frontend to Cloudflare Pages |

## What the system is

A React + Vite + TypeScript web app for a construction company's projects. Staff sign in by role. Each role sees only its modules, and project-scoped roles see only their assigned project.

The app runs in one of two modes:

| Mode | Set by | Data lives in | Used for |
| --- | --- | --- | --- |
| `demo` | `VITE_BACKEND_MODE=demo` (or unset) | Browser localStorage and IndexedDB | Local development only |
| `supabase` | `VITE_BACKEND_MODE=supabase` | Supabase PostgreSQL, Auth and private Storage | Production |

Demo accounts and sample data are in `src/demo/`. The production build does not include them.

## Architecture

```
Browser (React)
  pages/*.tsx ── useStore() ──> src/store.tsx
                                  ├─ production / supabase: src/backend/CloudStore.tsx
                                  └─ demo (dev only):       src/demo/DemoStore.tsx
                                          │
                                          ▼
                    Supabase
                      ├─ Auth (email + password, sessions)
                      ├─ PostgreSQL: RPC functions + tables (erp_*)
                      ├─ Storage: private document files
                      └─ Edge Function: manage-users (Admin-only user changes)
```

Pages never query the database directly. They read and write through the store. In supabase mode the store calls the RPC functions below.

### Key files

| File | Role |
| --- | --- |
| `src/store.tsx` | Store interface, chooses demo or cloud provider |
| `src/backend/config.ts` | Reads and validates `VITE_` settings; rejects secret keys |
| `src/backend/client.ts` | Creates the Supabase client (supabase mode only) |
| `src/backend/CloudStore.tsx` | Loads the snapshot, runs mutations, handles auth state |
| `src/modules.ts` | Module definitions: fields, seed rows, nav, approvals |
| `src/roles.ts` | Role labels and default actions |
| `src/metrics.ts` | Dashboard numbers, computed from module records |
| `src/filedb.ts` | Demo-mode file storage (IndexedDB) |
| `supabase/migrations/` | Schema, RPCs, access rules, archive rules, in filename order |
| `supabase/functions/manage-users/` | Edge Function for Admin user management |

### Database objects (public schema)

Tables: `erp_projects`, `erp_records`, `erp_profiles`, `erp_settings`, `erp_module_definitions`, `erp_audit`.

RPC functions the app calls:

| Function | Purpose |
| --- | --- |
| `erp_snapshot()` | Returns everything the signed-in user may read |
| `erp_mutate(jsonb, uuid)` | Writes records in one transaction, with version checks |
| `erp_finance_summary()` | Project-level finance totals |
| `erp_update_profile(jsonb)` | Updates the signed-in user's own profile |
| `erp_update_settings(jsonb)` | Updates company settings (Admin) |
| `erp_admin_profile(bigint, jsonb)` | Updates another user's profile (Admin) |
| `erp_delete_project(uuid, integer)` | Permanently deletes a project with no linked history (Admin) |

Each function is granted to `authenticated` only. Access to `anon` and `public` is revoked.

## Data refresh behavior

The app loads a full snapshot (`erp_snapshot`) when a user signs in. After that it reloads the snapshot:
- every 30 seconds while the tab is visible,
- when the window gets focus,
- after each successful mutation.

This is simple and always consistent, but it returns all visible data every time. It is the largest source of database load today. See Known issues.

## Local development

Requirements: Node.js and npm. Docker is needed only for `npm run test:db`.

```powershell
npm ci
npm run dev
```

Choose the mode with the env files:

- Demo mode: `.env.development.local` with `VITE_BACKEND_MODE=demo`. Demo accounts are on the login page in development only.
- Supabase mode: `.env.local` with the three variables below. Copy `.env.example` as the starting point.

```
VITE_BACKEND_MODE=supabase
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

Env files are git-ignored. Only `.env.example` is committed.

## Environment and secrets

| Name | Where | Secret? |
| --- | --- | --- |
| `VITE_BACKEND_MODE` | Build-time, frontend | No |
| `VITE_SUPABASE_URL` | Build-time, frontend | No |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Build-time, frontend | No (public by design; access is controlled by RLS and grants) |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only: `scripts/bootstrap-admin.mjs` and the Edge Function | **Yes**. Never put it in a `VITE_` variable or commit it. |
| `ERP_ADMIN_*` | Shell environment, one-time bootstrap | Password is secret |

The browser config rejects `sb_secret_` keys and service-role JWTs.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Local dev server (port 5173) |
| `npm run build` | TypeScript check, then production build into `dist/` |
| `npm run preview` | Serves `dist/` locally to test the production build |
| `npm test` | Unit tests (config rules, project delete rules) |
| `npm run test:db` | Database tests against a disposable PostgreSQL 17 container (needs Docker) |
| `npm run backend:admin` | One-time creation of the first Admin (needs server-side env variables) |

## Deployment

The frontend is uploaded manually with Wrangler to Cloudflare Pages (Direct Upload). A GitHub push does not publish the site. Steps are in [DEPLOYMENT.md](DEPLOYMENT.md).

Before uploading, confirm `.env.local` points to the intended Supabase project and has `VITE_BACKEND_MODE=supabase`.

## Operations

- Supabase project: `main` branch, production. Plan: Free. Check **Settings > Infrastructure** for compute, CPU, memory, and disk.
- Logs: Supabase dashboard **Logs > Postgres** and **Logs > API**.
- Active queries: run `select pid, state, now() - query_start as running_for, left(query, 150) from pg_stat_activity where state <> 'idle' order by query_start;` in the SQL Editor (read-only).

## Known issues

Last reviewed 2026-12-03. Each item is a fact from the code or the dashboard, not a guess.

1. **Database CPU was at 100% on the Free plan** from Nov 26 to Dec 3, and most Postgres requests failed in the same period. The most likely cause is the full-snapshot refresh (`erp_snapshot`) running often. Root cause not yet confirmed from query logs.
2. **Production mode depends on `VITE_BACKEND_MODE`.** The store picks the cloud provider from the production flag, but `src/backend/client.ts` reads the env variable. A production build without `VITE_BACKEND_MODE=supabase` would be inconsistent. Set it in every production build.
3. **Demo sample rows are still in the production bundle.** The seed rows in `src/modules.ts` are not moved to `src/demo/`.
4. **Lazy-loaded pages can fail after a new deployment.** A browser tab opened before a deploy may fail to load a page chunk until refreshed.
5. **Unused variables** in `src/pages/Dashboards.tsx` (`days`, `chk`, `setChk`, `items`, `role`). They do not break the build but should be removed.
6. **Finance limits** are listed in [SUPABASE-SETUP.md](SUPABASE-SETUP.md#remaining-product-limits).
7. **Business workflow gaps** (checklist gating, approval steps) are listed in [PROJECT-FLOW.md](PROJECT-FLOW.md).

## Reading order for a new developer

1. This file.
2. [PROJECT-FLOW.md](PROJECT-FLOW.md) for what the business does.
3. [SUPABASE-SETUP.md](SUPABASE-SETUP.md) for the backend and its checks.
4. [BACKEND.md](BACKEND.md) for the data model and access matrix.
5. [DEPLOYMENT.md](DEPLOYMENT.md) when you need to publish.
