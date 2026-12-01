# Nomow Web App — Routes

The tenant CRM in `apps/web`. This list is generated from the code:

- `apps/web/src/config/routes.ts`: navigation, command palette, breadcrumbs and the
  permissions each route needs;
- `apps/web/src/app/**/page.tsx`: the pages that exist.

When the two disagree, the code is right; update this file.

## How access works

- A route lists the permissions it needs (`requiredPermissions`). The user must hold **all** of
  them. An empty list means any signed-in user.
- The protected layout (`app/(protected)/protected-layout-client.tsx`) sends signed-out users to
  `/login`. Users without the route's permissions stay on the URL and see "no access" inside the
  app shell (`components/layout/access-denied.tsx`), with a link to their home page. The sidebar,
  command palette and topbar hide routes the user can't open.
- This is UX only. The API checks every request again.
- The app is served on each workspace's own host (`<slug>.nomow.app`). On the apex host, `/login`
  shows "find my workspace" instead of the sign-in form.
- Browser tab titles come from the same labels: each `page.tsx` exports
  `routeMetadata("/path")` (`lib/page-metadata.ts`), and the root layout adds "· Nomow"
  ("Users · Settings · Nomow").
- There are no dynamic routes. Detail views open in a drawer on the list page, keyed by a query
  parameter (for example `/leads?id=<leadId>`, `/projects?id=<projectId>`).

## Public

| Path | What it is | Permission |
| --- | --- | --- |
| `/login` | Sign in (or "find my workspace" on the apex) | none |
| `/forgot-password` | Request a password reset email | none |
| `/reset-password` | Set a new password from the emailed link | none |
| `/accept-invite` | Accept an invitation and set a password | none |
| `/` | Redirects to the home route (Today or Dashboard) or `/login` | none |
| `/403` | Access denied: inside the app shell when signed in, a sign-in prompt otherwise | none |

## Sidebar

| Path | What it is | Permission |
| --- | --- | --- |
| `/today` | The user's plan for the day (tasks, follow-ups) | `lead.read` |
| `/performance` | My performance: totals, bests, badges, rank | `analytics.read` |
| `/dashboard` | Agency overview | none |
| `/leads` | Leads list, board and lead detail drawer | `lead.read` |
| `/deals` | Reservations and contracts on won leads | `deal.read` |
| `/targets` | Monthly targets per person and for the workspace | `target.manage` |
| `/marketing-spend` | Spend per lead source, cost per lead/visit/deal | `spend.manage` |
| `/projects` | Projects catalog (detail drawer, updates, files) | `project.read` |
| `/developers` | Developers catalog | `developer.read` |
| `/files` | Uploaded documents and attachments | `file.read` |
| `/imports` | Lead CSV imports | `import-job.read` |
| `/exports` | CSV exports | `export-job.read` |
| `/support` | Chat with Nomow platform support | `support.read` |

## Settings (`/settings/*`)

The settings entry is visible when the user can open at least one section.

| Path | What it is | Permission |
| --- | --- | --- |
| `/settings` | General: organization name, logo, regional formats | `settings.read` |
| `/settings/plan` | Plan, contract and usage limits | `settings.read` |
| `/settings/users` | Members and invitations | `user.read` |
| `/settings/roles` | Roles and their permissions | `role.read` |
| `/settings/teams` | Teams and team leaders | `team.read` |
| `/settings/pipelines` | Pipelines and stages | `pipeline.read` |
| `/settings/lead-sources` | Lead sources | `lead-source.read` |
| `/settings/lost-reasons` | Lost reasons and recycle delays | `settings.read` |
| `/settings/custom-fields` | Custom lead fields | `settings.read` and `lead.read` |
| `/settings/workday` | Working hours, first-call deadline, daily goal | `settings.read` |
| `/settings/integrations` | API keys for inbound leads | `settings.manage` |
| `/settings/audit` | Audit log | `audit.read` |
| `/settings/targets` | Old path; redirects to `/targets` | none |
| `/settings/spend` | Old path; redirects to `/marketing-spend` | none |

## Account (`/account/*` and topbar)

| Path | What it is | Permission |
| --- | --- | --- |
| `/notifications` | Notification center | `notification.read` |
| `/account` | Profile | none |
| `/account/security` | Password and signed-in devices | none |
| `/account/notifications` | Notification preferences | none |
