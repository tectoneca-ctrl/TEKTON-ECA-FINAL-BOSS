# Tekton ECA

Project, site, finance, and workforce management app for Tekton ECA Construction Corporation.

Live frontend: https://tekton-eca-final-boss.pages.dev

## Quick start

```powershell
npm ci
npm run dev
```

This starts the app in demo mode with browser-only data. Production uses Supabase; see [Local development](docs/OVERVIEW.md#local-development).

## Documentation

Start with [docs/OVERVIEW.md](docs/OVERVIEW.md). It explains the architecture, setup, commands, known issues, and reading order.

| Doc | Contents |
| --- | --- |
| [OVERVIEW.md](docs/OVERVIEW.md) | System architecture, local setup, environment variables, commands, operations, known issues |
| [PROJECT-FLOW.md](docs/PROJECT-FLOW.md) | Business workflow from setup to closeout, roles, approvals, dashboards |
| [SUPABASE-SETUP.md](docs/SUPABASE-SETUP.md) | Creating the Supabase project, migrations, first Admin, checks |
| [BACKEND.md](docs/BACKEND.md) | Data model reference, derived values, access matrix |
| [DEPLOYMENT.md](docs/DEPLOYMENT.md) | Building and uploading the frontend to Cloudflare Pages |

## Features

- **Project selector** (Overview header) filters every dashboard. Client, Foreman, and Site Supervisor see only the project assigned to them in Users & Roles.
- **Project page** (`#project/P-001`) has Summary, Budget, Billing, Documents, Tasks, and Crew tabs. Tabs depend on role.
- **Dashboard numbers** are computed from module records in [src/metrics.ts](src/metrics.ts).
- **Approvals, leaves, payroll, deliveries, tasks, invoices, and attendance** write back to their modules and the audit log.
- **Command palette** opens with Ctrl+K.

## UX

Splash screen, button pending states, skeleton loaders on page change, upload progress with retry, toasts, empty states, and error states with retry live in [src/ux.tsx](src/ux.tsx).

## Brand

[src/Logo.tsx](src/Logo.tsx) draws the Tekton ECA mark as SVG (`Logo` and `LogoMark`). Use the `dark` variant for the app UI and `light` for white backgrounds. The favicon is [public/favicon.svg](public/favicon.svg).
