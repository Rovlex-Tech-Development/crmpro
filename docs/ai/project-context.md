# Nomow — Project Context

# Purpose

This document gives AI coding agents rapid context about Nomow (`nomow.app`). The repo and
package names still say `crmpro`; prose and UI say Nomow.

Read this file first before making architectural or implementation decisions.

This file provides:

- product context
- business context
- architectural intent
- project philosophy
- important constraints

For detailed implementation rules, also read:

- `/docs/ai/coding-rules.md`
- `/docs/architecture/*`
- `/docs/product/*`

Docs here have been wrong before. When a doc and the code disagree, check which is right and fix
the other.

---

# What is Nomow?

Nomow is a multi-tenant real-estate sales CRM for Egyptian brokerages (agencies that sell
developers' projects).

The product helps agencies manage:

- leads
- projects
- teams
- permissions
- pipeline activity
- accountability
- reporting

Nomow aims to replace fragmented workflows based on:

- spreadsheets
- WhatsApp groups
- manual lead tracking
- ad hoc team coordination

The product should feel like a modern premium B2B SaaS platform.

---

# Important Industry Context

This product is heavily influenced by real-world observations from the local real estate market.

Traditional real estate CRMs often model:

Property
→ Building
→ Unit
→ Availability
→ Price

Nomow intentionally avoids this for MVP.

Why?

Because many real estate marketing agencies do **not maintain reliable unit inventory inside CRMs**.

Unit-level data changes constantly:

- pricing may change daily or hourly
- availability changes frequently
- updates often come from WhatsApp groups

Agencies usually care more about:

- which project the client wants
- lead quality
- follow-up process
- conversion pipeline

Therefore Nomow is built around **projects**, not unit inventory.

This distinction is critical.

---

# Core Product Philosophy

Nomow prioritizes operational clarity over feature bloat.

Important values:

- simplicity
- speed
- accountability
- visibility
- maintainability

The product should solve real operational pain.

Avoid adding unnecessary complexity.

---

# Main User Types

There are two major application contexts.

---

## Tenant CRM

Used by agency users.

Actors:

- Agency Owner
- Manager
- Agent

This is the main product.

---

## Platform Admin Dashboard

Used internally by Nomow operators.

Actors:

- Super Admin
- Support Staff

This manages:

- tenants
- subscriptions
- platform operations

---

# Architecture Summary

Nomow is a pnpm + Turborepo monorepo.

Structure:

```text id="monorepo"
/apps
  /web          tenant CRM (Next.js), port 3001
  /admin        platform admin (Next.js), port 3002
  /website      public website at nomow.app (Next.js), port 3003
  /api          tenant API (NestJS), port 3000
  /admin-api    platform admin API (NestJS), port 3100

/packages
  /shared       @crmpro/shared: permissions, bootstrap defaults, error contract, brand, workspace URLs
  /database     @crmpro/database: Prisma schema, migrations, seed, client
  /nest-common  @crmpro/nest-common: backend code shared by api and admin-api (password service,
                pagination, list responses, rate-limit service, Redis socket adapter,
                validation pipe options)
  /ui           @crmpro/ui: UI primitives shared by web and admin, built on Base UI

/infra          server deploy: Compose, Caddyfile, deploy.sh (docs/infrastructure/)
/docker         local Postgres, Redis, Adminer, Mailpit
```

---

## CRM App

Tenant-facing frontend.

Served on each workspace's own host (`<slug>.nomow.app`); the apex host shows "find my
workspace". Routes and their permissions: `/docs/web/routes.md`.

Responsibilities:

- Today (the agent's daily plan), dashboard, My performance
- leads, deals, targets, marketing spend
- projects, developers, files, imports, exports
- settings, account, notifications, support chat

Tech:

- Next.js 16 (App Router), React 19
- Tailwind 4
- shadcn/ui patterns on Base UI (`packages/ui`)
- TanStack Query and Table, Zustand

---

## Admin App

Internal platform dashboard.

Responsibilities:

- tenant provisioning and management
- plans and contracts
- platform admins, audit logs
- support conversations, system health, failed imports

Routes and permissions: `/docs/admin/routes.md`.

Tech: same as the CRM app.

---

## Website App

Public marketing site at `nomow.app` (`apps/website`). Today a bilingual (English/Arabic)
"coming soon" page with real product screenshots and a demo request form; it grows into the full
website.

Responsibilities:

- marketing pages, in `/en` and `/ar`
- demo requests: emailed to the team for now (`DEMO_EMAIL_TO`, over SMTP); later sent as leads
  to Nomow's own workspace through the inbound leads API, once production has that workspace
  (`apps/website/src/features/demo/actions.ts`)

It has no auth, no tenant data and no business logic. See `/docs/website/README.md`.

---

## API

Central backend (`apps/api`).

This is the source of truth for business logic.

Tech:

- NestJS 11
- Prisma 7 (with `@prisma/adapter-pg`)
- PostgreSQL
- Redis (Valkey on servers): BullMQ queues, caches, rate limits, Socket.IO fan-out
- S3-compatible storage (Cloudflare R2 on servers), presigned uploads and downloads

The BullMQ workers (import, export, cleanup, notifications) and the scheduler run inside the API
process. There is no separate worker deployable.

---

## Admin API

Platform control plane (`apps/admin-api`). Its own auth, sessions, RBAC and audit tables; it
never reuses tenant users or permissions. It writes to the shared database directly and calls
the tenant API only to read monitoring data. See `/docs/admin-api/project-context.md`.

---

# Critical Architectural Principles

---

## Business Logic Lives in Backend

Frontend should stay relatively thin.

Frontend responsibilities:

- UI
- interactions
- API calls

Backend responsibilities:

- validation
- authorization
- business rules
- persistence

Never move critical business logic to frontend.

---

## Multi-Tenancy is Core

Nomow is multi-tenant from day one.

Each tenant is an agency.

Tenant isolation is mandatory.

Cross-tenant data leakage is considered a critical security bug.

Assume all business entities are tenant-scoped unless explicitly documented otherwise.

Examples:

- users
- leads
- projects
- roles
- audit logs

---

## Roles Are Dynamic

Tenants can create custom roles.

Do not assume fixed roles like:

- admin
- manager
- agent

These are only defaults.

Permissions—not role names—control authorization.

Always prefer:

permission checks

over:

role name checks

---

# MVP Scope

Built today (`apps/api/src/modules`):

- authentication, account recovery, invitations, my account
- tenants (provisioned from the admin app; no public signup)
- users, roles & permissions, teams (team leaders and lead visibility scope)
- leads: pipelines and stages, notes, timeline, interactions, bulk actions, merge, saved views
- custom fields on leads
- workflow: tasks, the Today plan, stage rules, lost reasons
- deals (reservations and contracts on won leads)
- monthly targets
- marketing spend per lead source (cost per lead, visit and deal)
- developers, projects, project updates (news and files per project)
- files (signed upload, folders, lead attachments)
- import / export jobs (lead CSV)
- analytics dashboard (v2) and My performance (daily stats, achievements)
- notification center and preferences (in-app and email)
- API keys and the inbound leads API (`/docs/api/inbound-leads.md`)
- organization settings, plan & usage (display only; no payments)
- support chat with the Nomow team
- audit logs
- monitoring (health, jobs, metrics)

---

# Explicitly Not in MVP

Do not build these unless explicitly requested.

Excluded from MVP:

- AI features
- WhatsApp integration
- Meta Ads integration
- Google Calendar / Outlook sync
- Google Ads integration
- payment gateway billing
- mobile applications
- recurring tasks, task dependencies, gantt views

These are future modules.

The confirmed post-MVP direction is documented in:

- `/docs/product/phase-2-roadmap.md`
- `/docs/product/competitive-positioning.md`
- `/docs/architecture/meta-platform-integrations.md`

In summary, Phase 2 begins with tenant-owned Meta messaging through a channel-neutral backend,
launching WhatsApp before Messenger and Instagram Direct. Ads attribution follows messaging.
Project Files stores raw developer documents and does not introduce live unit inventory or
committed AI spreadsheet parsing. These decisions do not expand the MVP.

---

# UI / UX Direction

The product should feel:

- premium
- modern
- fast
- enterprise-grade

Design direction:

- dark sidebar
- light content
- emerald accent
- subtle shadows
- strong table readability

Visual inspiration:

- Linear
- modern SaaS dashboards
- premium enterprise tooling

Avoid:

- flashy gradients
- glassmorphism
- gimmicky animations
- cluttered enterprise UI

---

# Coding Philosophy

When implementing features, prefer:

- clear code
- explicit naming
- low abstraction
- composable modules
- predictable architecture

Avoid:

- premature optimization
- overengineering
- clever abstractions
- unnecessary dependencies

Simple and maintainable beats clever.

---

# AI Behavior Expectations

When working on Nomow:

1. Read existing code before changing patterns
2. Follow documentation before making assumptions
3. Preserve architecture consistency
4. Respect module boundaries
5. Prioritize security and maintainability

If requirements are ambiguous:

Do not invent business requirements.

Ask or keep implementation extensible.

---

# Implementation Facts

Things that are easy to get wrong. Check the code if in doubt.

## Runtime

- Both Next apps proxy `/api/*` to their API (`API_PROXY_TARGET`), so browser calls are
  same-origin. There are no Next route handlers or middleware.
- Socket.IO carries only "something changed" signals; clients refetch over HTTP. Socket
  handshakes check the session, user and tenant like HTTP requests do.
- On servers, the project Caddy routes by host: workspace hosts and the apex to web + api, the
  admin host to admin + admin-api, the website host to the website
  (`infra/compose/Caddyfile`, `/docs/infrastructure/deployment-plan.md`).

## Auth and tenant isolation

- Access tokens are short-lived JWTs. Refresh tokens are opaque, stored hashed in a session row,
  rotated on every refresh, and sent as an httpOnly cookie on both planes. The tenant refresh
  cookie is host-only, so it never reaches another workspace.
- Permissions are not in the JWT. They are loaded from the database on each request.
- Tenant isolation is by convention: every service takes `tenantId` from the authenticated user
  and puts it in every query. There is no row-level security and no automatic Prisma tenant
  filter, so a missed `tenantId` is a cross-tenant leak.
- A route without `@RequirePermission` (or `@RequirePlanFeature`) is open to any signed-in user.
  Leaving the decorator off is a security decision.

## Database

- One PostgreSQL database and one Prisma schema (`packages/database/prisma/schema.prisma`) for
  both APIs.
- Some unique rules are partial indexes that exist only in migration SQL. **Never run
  `prisma db push`.** See `/docs/database/conventions.md`.
- Every `pnpm db:*` command reads `DATABASE_URL` from `apps/api/.env`.
- The seed replaces demo CRM data and uses public default passwords unless `SEED_*` variables
  are set (it refuses to run in production without them). Never run `db:seed` or `db:reset`
  against a database you care about.
- Redis/Valkey holds BullMQ queue state. Don't flush it as if it were only a cache.

## Build

- `@crmpro/*` packages resolve from their `dist`, so they must be built first (Turbo does this
  for `dev` and `build`).
- `apps/*/src/common/prisma/prisma-adapter.factory.ts` serializes queries inside a transaction
  on purpose (a Prisma/pg compatibility workaround). Don't simplify it.

---

# Final Rule

When unsure, optimize for code that:

- a senior engineer can understand quickly
- is easy to debug
- is safe in a multi-tenant environment
- can scale with product growth
