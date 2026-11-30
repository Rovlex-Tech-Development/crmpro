# Nomow — Environments

# Overview

Nomow runs in multiple environments throughout the software lifecycle.

Each environment serves a specific purpose.

This document defines:

- available environments
- purpose of each environment
- infrastructure expectations
- configuration rules

Consistent environment management is critical for reliable development and deployment.

---

# Environment Philosophy

Each environment should be isolated.

Changes in one environment must not unintentionally affect another.

Core goals:

- safe development
- reliable testing
- stable production

Environments should remain as similar as practical while preserving safety.

---

# Supported Environments

Nomow currently defines three main environments:

- Local
- Staging
- Production

Optional future environments may be added if needed.

---

# Local Environment

Purpose:
Developer machine for active development.

This is where engineers and AI agents iterate quickly.

---

## Characteristics

Optimized for:

- rapid iteration
- debugging
- local testing
- hot reload

---

## Typical Setup

Applications run natively (`pnpm dev:all`, or one stack with `pnpm dev:web-stack` /
`pnpm dev:admin-stack`):

- web (tenant CRM)
- admin (platform admin)
- website (public site)
- api (tenant API, with its BullMQ workers in-process)
- admin-api (platform admin API)

Infrastructure runs in Docker (`docker/docker-compose.local.yml`, `pnpm docker:up`):

- PostgreSQL 17
- Redis 8 (production uses Valkey, which speaks the same protocol)
- Adminer
- Mailpit (catches outgoing email; inbox on port 8025)

There is no local S3 service. Point the API at a real bucket or an S3-compatible server.

Workspaces are reached on `http://<slug>.localhost:3001`; `http://localhost:3001` is the apex
("find my workspace").

---

## Ports

Default local ports:

- API → 3000
- Web (tenant CRM) → 3001
- Admin → 3002
- Website → 3003
- Admin API → 3100

The web and admin apps proxy `/api/*` to their API (`API_PROXY_TARGET`, defaults
`http://localhost:3000` and `http://localhost:3100`), so the browser stays same-origin.

These may change but should remain documented.

---

## Local Requirements

Local environment should support:

- database migrations
- queue processing
- auth flows
- file handling
- seed data

---

# Staging Environment

Purpose:
Pre-production validation.

Staging should mimic production as closely as practical.

Today staging runs on a shared server as the `crmpro-staging` project (Docker Compose, deployed
by `infra/deploy.sh`). It is also the sales demo: its first deploy loads the demo seed. Until
production exists it also serves the public website on `nomow.app`. Hosts, services and the
deploy are in `docs/infrastructure/deployment-plan.md`.

---

## Use Cases

Used for:

- integration testing
- QA
- deployment verification
- UAT
- demo environments

---

## Characteristics

Staging should include:

- production-like infrastructure
- realistic data volume
- production-like configuration

But without production customer data. Staging holds only the demo seed.

---

## Requirements

Staging must validate:

- deployment process
- migrations
- environment variables
- background jobs
- integrations

Staging should catch issues before production.

---

# Production Environment

Purpose:
Customer-facing live system.

This environment serves real agencies. It does not exist yet; it will get its own server with
the same layout as staging (`docs/infrastructure/deployment-plan.md`).

Reliability and security are critical.

---

## Requirements

Production must prioritize:

- security
- availability
- observability
- backup strategy
- performance

---

## Production Infrastructure

Typical production infrastructure may include:

Applications:

- web, admin and website (Next.js)
- api (BullMQ workers and the scheduler run in the same process)
- admin-api

Infrastructure:

- PostgreSQL
- Valkey (queues, caches, rate limits, Socket.IO fan-out)
- Cloudflare R2 for files (S3 API)
- Resend for email (SMTP)

---

# Environment Configuration Rules

Configuration must be environment-specific.

Examples:

- URLs
- secrets
- database connections
- API keys
- logging verbosity

Hardcoding environment-specific values is forbidden.

Use environment variables.

---

# Secret Management

Secrets must never be committed to git.

Examples:

- JWT secrets
- database passwords
- API keys
- encryption keys

Use secure secret management.

---

# Environment Variable Strategy

Each application manages its own environment configuration.

Applications:

- web
- admin
- website
- api
- admin-api

Each app may have different required variables. The backends validate theirs at boot
(`apps/*/src/config/env.validation.ts`) and refuse to start when a required one is missing.

Example categories:

Frontend:

- public API URLs
- public feature flags

Backend:

- database
- Redis / Valkey
- auth secrets
- internal config

Frontend `NEXT_PUBLIC_*` values are baked in at build time, so the web image is built per
environment.

---

# Local Environment Files

Recommended pattern:

```text
apps/web/.env.local
apps/admin/.env.local
apps/website/.env.local
apps/api/.env
apps/admin-api/.env
```

Every Prisma command (`pnpm db:*`) reads `DATABASE_URL` from `apps/api/.env`, even for admin
work.

Committed templates:

```text
apps/web/.env.example
apps/admin/.env.example
apps/website/.env.example
apps/api/.env.example
apps/admin-api/.env.example
```

On a server, non-secret settings are in `infra/compose/<env>.env` and secrets in the server's
own file (template: `infra/secrets.example.env`).

Real secrets should not be committed.

---

# Database Strategy by Environment

Each environment has its own PostgreSQL instance.

Never share production database with local or staging.

The database name is `crmpro` everywhere: local (`DATABASE_URL` in `apps/api/.env.example`),
staging (the `postgres` service in `infra/compose/compose.yml`) and, later, production.
Isolation comes from separate servers and Compose projects (`crmpro-staging`, `crmpro`), not
from the name.

Environment isolation is mandatory.

---

# Logging by Environment

Logging verbosity differs by environment.

---

## Local

Verbose logging allowed.

Useful for debugging.

---

## Staging

Moderate logging.

Useful for QA and deployment validation.

---

## Production

Structured logs preferred.

Avoid noisy debug logs.

Include context such as:

- requestId
- userId
- tenantId

---

# Feature Flags

Optional feature flags may vary by environment.

Examples:

Feature enabled in:

- local
- staging

Disabled in:

- production

Useful for gradual rollouts.

---

# AI / Developer Rules

Rule 1
Never hardcode environment-specific URLs.

---

Rule 2
Never commit secrets.

---

Rule 3
Each environment must have isolated infrastructure.

---

Rule 4
Production configuration must be treated as sensitive.

---

# Meta Integration Environments

Phase 2 Meta integrations have a separate provider-readiness boundary from Nomow's normal
local/staging/production environments.

## Development and Test

The integration stack can be developed before company registration using:

- a personal Meta developer account;
- test WhatsApp Business Account numbers and Meta test assets;
- the free Marketing API Sandbox Ad Account.

Test assets and simulated ad data must remain isolated from production tenant data.

## Production Readiness

Before onboarding real tenants at scale, Nomow requires legal company registration, Meta Business
Verification, the necessary App Review/access approvals, and a production System User token
strategy. Each tenant separately owns and verifies its Meta business assets.

The current planning assumption is a limit of 10 new tenant onboardings per week before Nomow
Business Verification and 200 per week afterward. Revalidate this external limit before launch.

Production tokens are secrets. They must be encrypted at rest, excluded from logs and browser
clients, revocable, and isolated by tenant and environment.

See [`meta-platform-integrations.md`](meta-platform-integrations.md) for the complete ownership,
token, webhook, and release-gate design.
