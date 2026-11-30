# Nomow — Permissions & Authorization Architecture

# Overview

Nomow uses Role-Based Access Control (RBAC) for authorization.

Authorization determines:

- what actions a user can perform
- what resources a user can access
- what UI capabilities should be visible

Authentication answers:

> Who is the user?

Authorization answers:

> What is the user allowed to do?

These are separate concerns.

---

# Core Principle

Permissions are the source of truth for authorization.

Roles are containers of permissions.

Users receive permissions through roles.

Relationship:

Tenant
→ Roles
→ Permissions
→ Users

This allows each tenant to customize access control.

---

# Authorization Goals

The permissions system must support:

- secure backend authorization
- flexible tenant-defined roles
- fine-grained access control
- frontend UX adaptation
- future extensibility

---

# Why Custom Roles?

Different agencies operate differently.

Example agency A:

- Admin
- Manager
- Agent

Example agency B:

- Owner
- Team Lead
- Sales
- Call Center
- QA Reviewer

Hardcoded roles are too restrictive.

Nomow allows tenants to create custom roles.

Roles are tenant-scoped.

---

# Permission Model

Permissions are atomic capability identifiers.

Each permission represents one allowed action.

Examples:

```text id="perms"
lead.read
lead.create
lead.update
lead.assign
project.read
project.create
settings.manage
```

Permissions should be:

- stable
- predictable
- machine-readable

---

# Permission Naming Convention

Use:

```text id="permformat"
resource.action
```

Pattern:

```text id="permformat2"
<module>.<action>
```

Keys with more than one word use a hyphen: `lead-note.create`, `import-job.read`,
`lead.read-all`.

---

# Permission Keys

The source of truth is `PERMISSIONS` and `ADMIN_PERMISSIONS` in
`packages/shared/src/auth/permissions.ts`. Use the constants (`PERMISSIONS.LEAD_READ`), never
string literals, in backend code.

## Tenant permissions (`PERMISSIONS`)

| Group | Keys |
| --- | --- |
| Leads | `lead.create`, `lead.read`, `lead.update`, `lead.assign`, `lead.merge`, `lead.read-team`, `lead.read-all` |
| Deals | `deal.read`, `deal.write`, `deal.cancel` |
| Targets & spend | `target.read`, `target.manage`, `spend.manage` |
| Teams | `team.read`, `team.manage` |
| Lead notes | `lead-note.create`, `lead-note.read`, `lead-note.update`, `lead-note.delete` |
| Lead sources | `lead-source.create`, `lead-source.read`, `lead-source.update`, `lead-source.delete` |
| Developers | `developer.create`, `developer.read`, `developer.update`, `developer.delete` |
| Projects | `project.create`, `project.read`, `project.update`, `project.delete` |
| Pipelines | `pipeline.create`, `pipeline.read`, `pipeline.update`, `pipeline.delete` |
| Users | `user.create`, `user.read`, `user.update`, `user.manage` |
| Roles | `role.read`, `role.manage` |
| Files | `file.upload`, `file.read`, `file.delete`, `file.manage` |
| Imports | `import-job.create`, `import-job.read` |
| Exports | `export-job.create`, `export-job.read` |
| Analytics | `analytics.read` |
| Notifications | `notification.read`, `notification.update`, `notification.delete` |
| Support | `support.read`, `support.create`, `support.update` |
| Audit | `audit.read` |
| Organization | `billing.manage`, `settings.read`, `settings.manage` |

**Removed keys.** `lead.delete`, `user.delete`, `role.create`, `role.update`, `role.delete` and
`tenant.manage` were never enforced by any endpoint. They were removed; migration
`20261129100000_remove_unused_permissions` dropped them from existing roles.

Notes on specific keys:

- `lead.read-team` and `lead.read-all` are data scopes, not actions. Without either, a user sees
  their own leads plus unassigned ones. `lead.read-team` adds the leads of their team(s);
  `lead.read-all` shows every lead in the organization.
- Roles: reads need `role.read`; every write (create, update, change permissions, archive) needs
  `role.manage`.
- Imports and exports are `import-job.create` / `export-job.create`. There is no `lead.import` or
  `lead.export`.
- `billing.manage` shows price and payment terms on the plan page. There is no `billing.read`.

## Platform admin permissions (`ADMIN_PERMISSIONS`)

| Group | Keys |
| --- | --- |
| Admins | `admin.manage` |
| Tenants | `tenant.read`, `tenant.create`, `tenant.update`, `tenant.suspend` |
| Plans | `plan.read`, `plan.create`, `plan.update`, `plan.delete` |
| Contracts | `contract.read`, `contract.create`, `contract.update`, `contract.terminate` |
| Platform | `platform-analytics.read`, `audit.read`, `support.access` |

Admin keys live in their own tables (`AdminPermission`) and are never mixed with tenant keys,
even where the strings match (`audit.read`).

---

# Role Model

A role is a named collection of permissions.

Examples:

---

## Admin Role

Likely has:

- all lead permissions
- all project permissions
- settings management
- user management

---

## Manager Role

Likely has:

- read leads
- assign leads
- update leads
- read analytics

May not have:

- billing access
- role management

---

## Agent Role

Likely has:

- read assigned leads
- update assigned leads
- create notes

May not have:

- delete leads
- manage users
- modify settings

---

# Default Roles

When a tenant is provisioned, it gets three default roles
(`packages/shared/src/bootstrap/tenant-bootstrap.constants.ts`):

- **Owner**: every tenant permission.
- **Manager**: everything except `billing.manage`, `settings.manage`, `spend.manage`,
  `notification.delete`, `user.manage`, `role.manage` and `lead.read-team` (managers keep
  `lead.read-all`).
- **Agent**: day-to-day lead work: own and unassigned leads, notes, deals on their own wins,
  read access to the catalog, uploads, analytics, notifications and support.

Tenants may later:

- modify defaults
- create new roles
- remove unused roles

---

# Custom Roles

Tenants can create custom roles.

Examples:

- Call Center
- Sales Intern
- Marketing Analyst
- Operations Manager

Custom roles allow tenant-specific workflows.

---

# Permission Storage

Permissions should be centrally defined in code.

Reason:

Permission names must remain consistent.

Bad:

Random strings across codebase.

Example:

```ts id="badperm"
"lead_read";
"readLead";
"lead.read";
```

Inconsistent.

---

Good:

Shared constants or enums.

Example:

```ts id="goodperm"
Permission.LEAD_READ;
```

This should live in:

```text id="sharedperm"
/packages/shared
```

Examples:

- enums
- constants
- permission registry

---

# Backend Enforcement

Backend authorization is mandatory.

This is the primary security layer.

Every protected action must verify:

1. user authenticated
2. tenant valid
3. resource belongs to tenant
4. permission granted

All four checks matter.

---

# Important Rule

Frontend permission checks are not security.

They improve UX only.

Backend must always validate permissions.

Never rely on frontend restrictions for security.

---

# Authorization Flow

Protected request flow:

Request
→ Authentication Guard
→ Tenant Resolution
→ Permission Guard
→ Controller
→ Service

Permission checks happen before business logic executes.

---

# Acting on Other Users

Holding `user.update` or `user.manage` is not enough to act on any user.
`UserGuardService.assertActorCanManageUser`
(`apps/api/src/modules/users/services/user-guard.service.ts`) also requires:

- the actor holds **every** permission the target's role holds, so nobody can manage someone
  more powerful than themselves;
- only an Owner may act on an Owner.

Assigning a role follows the same rule: the actor must hold every permission in that role.

---

# Example Backend Check

Example action:

User attempts to create lead.

Required permission:

```text id="leadcreate"
lead.create
```

Flow:

1. authenticate user
2. resolve role
3. resolve permissions
4. verify permission exists
5. allow or reject

---

# Permission Guards

Authorization should be implemented using backend guards.

Recommended pattern in NestJS:

- custom decorators
- permission guard
- metadata reflection

Example concept:

Controller route declares required permission.

Guard verifies access.

This keeps authorization declarative and reusable.

---

# Resource-Level Authorization

Permissions alone may not be sufficient.

Sometimes ownership matters.

Example:

Agent has:

```text id="leadupdate"
lead.update
```

Question:

Can they update any lead?

Maybe not.

Business rule may say:

Agent may update only assigned leads.

This is resource-level authorization.

Examples:

---

## Global Permission Check

Can user update leads?

Yes / No

---

## Resource Ownership Check

Can user update this specific lead?

Depends on:

- assignment
- ownership
- business rules

Both may be required.

---

# Frontend Authorization

Frontend uses permissions for UI adaptation.

Examples:

Show/hide:

- buttons
- pages
- actions
- menu items
- table actions

Examples:

Without permission:

Hide:

- Delete button
- Import button
- Settings page

---

# UI Principle

Prefer disabling or hiding inaccessible actions.

This improves clarity and reduces confusion.

---

# Recommended Frontend Pattern

Avoid scattered permission checks like:

```tsx id="badfrontend"
if (user.permissions.includes(...))
```

across random components.

This becomes messy.

---

Preferred pattern:

Centralized permission utilities.

Examples:

- permission hooks
- permission context
- guard components
- route metadata

This improves maintainability.

---

# Route-Level Authorization

Some pages require permissions to access.

Examples:

---

## Settings Page

Requires:

```text id="settingsmanage"
settings.read
```

Saving changes needs `settings.manage`.

---

## Plan & Usage Page

Requires `settings.read`. Price and payment terms are shown only with `billing.manage`.

---

## Roles Management

Requires:

```text id="rolemanage"
role.read
```

Editing roles needs `role.manage`.

The full route list with permissions is in `docs/web/routes.md` and `docs/admin/routes.md`.

---

# Permission Loading

Permissions are not stored in the access token and not cached across requests.
`PermissionsGuard` loads the user's permission keys from the database once per request
(`apps/api/src/common/auth/services/permissions.service.ts`), so a role change applies to the
next request.

A route needs **all** the permissions it declares. A route with no `@RequirePermission` is open
to any authenticated user, so leaving the decorator off is a security decision.

---

# Super Admin Permissions

Admin dashboard uses separate authorization model.

Super admins are platform operators.

They may access:

- all tenants
- global analytics
- subscription controls

This authorization layer is separate from tenant RBAC.

Do not mix tenant roles with super admin roles.

---

# AI / Developer Rules

All AI agents and developers must follow these rules.

---

Rule 1
Never hardcode role names in business logic.

Bad:

- if role == admin

Good:

- check permissions

---

Rule 2
Permissions are the source of truth, not role names.

---

Rule 3
Backend permission checks are mandatory for protected actions.

---

Rule 4
Frontend permission checks improve UX but are not security.

---

Rule 5
Custom tenant roles must be supported by design.

System architecture must assume roles are dynamic.
