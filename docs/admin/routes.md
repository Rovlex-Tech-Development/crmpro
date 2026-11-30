# Nomow Admin App — Routes

The platform admin dashboard in `apps/admin`, used by Nomow staff only. It is served on
`admin.nomow.app` (staging: `admin-staging.nomow.app`) and talks to `apps/admin-api`. Its
permissions are `ADMIN_PERMISSIONS` from `packages/shared/src/auth/permissions.ts`, a separate
set from tenant permissions.

This list is generated from the code:

- `apps/admin/src/config/routes.ts`: navigation and the permissions each route needs;
- `apps/admin/src/app/**/page.tsx`: the pages that exist.

When the two disagree, the code is right; update this file.

## How access works

- A route needs **all** listed permissions, unless it sets `requireAnyPermission` (then any one
  is enough). An empty list means any signed-in admin.
- Sub-paths inherit their parent's permissions (`/tenants/new` uses the `/tenants` entry).
  Pages may check more inside, for example creating a tenant needs `tenant.create`.
- The protected layout sends signed-out admins to `/login` and admins without access to `/403`.
  This is UX only; the admin API checks every request again.

## Public

| Path | What it is | Permission |
| --- | --- | --- |
| `/login` | Admin sign in | none |
| `/` | Redirects to `/dashboard` | none |
| `/403` | Access denied | none |

## Main

| Path | What it is | Permission |
| --- | --- | --- |
| `/dashboard` | Ops console: queues and health | none |
| `/tenants` | Tenants (agencies and their workspaces) | `tenant.read` |
| `/tenants/new` | Provision a tenant (form needs `tenant.create`) | `tenant.read` |
| `/tenants/[id]` | Tenant detail: status, contract, usage, notes | `tenant.read` |
| `/plans` | Subscription plan templates | `plan.read` |
| `/plans/[id]` | Plan detail | `plan.read` |
| `/contracts` | Commercial contracts | `contract.read` |
| `/contracts/[id]` | Contract detail | `contract.read` |

## Platform

| Path | What it is | Permission |
| --- | --- | --- |
| `/admins` | Platform staff accounts | `admin.manage` or `audit.read` |
| `/admins/[id]` | Admin detail | `admin.manage` or `audit.read` |
| `/audit-logs` | Admin audit trail and security events | `audit.read` |
| `/system` | Health, queues, workers and jobs | `support.access` |
| `/imports` | Failed and partial import jobs across tenants | `platform-analytics.read` |
| `/support` | Support conversations with tenant users | `support.access` |
