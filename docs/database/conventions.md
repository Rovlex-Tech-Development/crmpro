# Nomow — Database Conventions

Rules that apply to every table. The schema itself is
`packages/database/prisma/schema.prisma` (the source of truth); `schema.md` explains the core
domain models.

---

## Onboarding

Tenants are created only by the admin API
(`apps/admin-api/src/modules/tenants/services/tenant-provisioning.service.ts`), in one
transaction:

1. Tenant row is created, linked to its contract, with a `TenantSettings` row
2. Default roles (Owner, Manager, Agent) are created
3. Their permissions are assigned
4. Owner user is created
5. Default lead sources and lost reasons are created
6. One default pipeline and its stages are created

The defaults live in `packages/shared/src/bootstrap/tenant-bootstrap.constants.ts`.

---

## IDs

All business entities use UUIDs.

Avoid sequential integer IDs for tenant-owned records.

---

## Timestamps

All domain entities include:

- createdAt
- updatedAt

Standard across CRM and system entities, including:

- Project, LeadSource, Pipeline, PipelineStage
- Lead, LeadProjectInterest, LeadNote
- ImportJob, ExportJob
- Developer

Append-only / immutable entities use `createdAt` only (no `updatedAt`):

- LeadActivity
- AuditLog

Operational entities may additionally include:

- completedAt
- deletedAt

Timestamps support sorting, analytics, SLA tracking, and dashboards — especially on `Lead`.

---

## Denormalized `tenantId`

Some entities store `tenantId` even though tenant ownership is already reachable through a parent relation.

Examples:

```text
PipelineStage → Pipeline → Tenant
LeadActivity  → Lead → Tenant
LeadNote      → Lead → Tenant
```

### Real FK vs denormalized copy

| Pattern | Entities | `tenantId` in DB |
| ------- | -------- | -------------- |
| **Real foreign key** | `Pipeline`, `Lead`, `Project`, `LeadSource`, `FileAsset`, `AuditLog`, `ImportJob`, `ExportJob`, `Developer`, `Role`, `User` | FK to `Tenant` — draw `Tenant \|\|--o{ Entity` in ERD |
| **Denormalized copy (no FK)** | `PipelineStage`, `LeadActivity`, `LeadNote` | Plain column — **not** a Prisma/DB relation |

On denormalized tables:

- `tenantId` is a **cached copy** for fast filtering and composite indexes
- **No database foreign key** to `Tenant`
- Application layer sets `tenantId` from the parent on create and validates on update
- ERD shows **no** `Tenant → PipelineStage` (or similar) line — ownership is via the parent chain only

`tenantId` is denormalized on these tables for:

- fast tenant-scoped queries without extra joins
- simpler Prisma `where: { tenantId }` filters
- composite indexes such as `(tenantId, createdAt)`

**Application rule:** denormalized `tenantId` must always match the parent chain.

Examples:

- `pipelineStage.tenantId === pipeline.tenantId`
- `leadActivity.tenantId === lead.tenantId`
- `leadNote.tenantId === lead.tenantId`

Prisma shape (denormalized — no `@relation` on `tenantId`):

```prisma
model PipelineStage {
  tenantId String @db.Uuid // denormalized copy — not a relation
  pipeline Pipeline @relation(fields: [pipelineId], references: [id])
  // ...
}
```

---

## Unique Constraints

Required or strongly recommended uniqueness rules.

| Entity | Constraint | Notes |
| ------ | ---------- | ----- |
| `Tenant` | `slug` unique | Already required |
| `Permission` | `key` unique | Global |
| `User` | `@@unique([tenantId, email])` | Tenant-scoped login |
| `Role` | `(tenantId, name)` among live rows | Partial unique index (see below) |
| `Developer` | `(tenantId, name)` among live rows | Partial unique index (see below) |
| `Project` | `(tenantId, name)` among live rows | Partial unique index (see below) |
| `Pipeline` | `@@unique([tenantId, name])` | No duplicate pipeline names |
| `LeadSource` | `@@unique([tenantId, name])` | No duplicate source names |
| `PipelineStage` | `@@unique([pipelineId, sortOrder])` | No two stages at same position |
| `PipelineStage` | `@@unique([pipelineId, name])` | Recommended — no duplicate stage names in one pipeline |
| `LeadProjectInterest` | `@@unique([leadId, projectId])` | Composite PK |

### Partial unique indexes (raw SQL only)

Some rules hold only among live rows (or rows in a given state). Prisma can't express a
partial index, so these exist only in migration SQL. The models carry a comment and a plain
`@@index` instead.

| Index | Rule | Migration |
| --- | --- | --- |
| `Role_tenantId_name_active_key` | Role name unique per tenant among live rows | `20261116121000_partial_unique_names` |
| `Developer_tenantId_name_active_key` | Developer name unique per tenant among live rows | `20261116121000_partial_unique_names` |
| `Project_tenantId_name_active_key` | Project name unique per tenant among live rows | `20261116121000_partial_unique_names` |
| `Team_tenant_lower_name_key` | Team name unique per tenant, case-insensitive, among live rows | `20261117200000_teams_lead_scope` |
| `FileFolder_sibling_name_active_key` | Folder name unique among live siblings, case-insensitive | `20261116140000_file_folders` |
| `TenantContract_one_active_per_tenant_key` | One live `ACTIVE` contract per tenant | `20260630180000_one_active_contract_per_tenant` |
| `Lead_tenant_external_id_key` | `externalId` unique per tenant among live leads | `20261117250000_import_wizard_api_keys` |
| `Deal_leadId_live_key` | One non-cancelled deal per lead | `20261117270000_deals_targets_spend` |
| `Target_user_period_metric_key`, `Target_workspace_period_metric_key` | One target per person (or workspace) per period and metric | `20261117270000_deals_targets_spend` |

Because of these: **never run `prisma db push`**, and review any generated migration that tries
to drop them.

---

## Recommended Indexes

Define hot-query indexes at schema design time. CRM list and timeline queries are index-sensitive at scale.

### Leads list

Typical filters: `tenantId`, `pipelineId`, `pipelineStageId`, `assignedUserId`, `createdAt`, `status`.

```prisma
@@index([tenantId, pipelineStageId, assignedUserId])
@@index([tenantId, createdAt(sort: Desc)])
@@index([tenantId, status])
@@index([tenantId, primaryPhoneNormalized]) // dedupe / search
@@index([tenantId, secondaryPhoneNormalized]) // dedupe (secondary match path)
```

### Lead activity timeline

```prisma
@@index([leadId, createdAt(sort: Desc)])
@@index([tenantId, createdAt(sort: Desc)]) // on LeadActivity denormalized tenantId
```

### Audit logs

```prisma
@@index([tenantId, createdAt(sort: Desc)])
```

### Pipeline stages

```prisma
@@index([tenantId])              // denormalized copy — fast tenant filter
@@index([pipelineId, sortOrder])
```

### File assets

```prisma
@@index([tenantId, category])
@@index([leadId])
@@index([projectId])
objectKey String @unique         // globally unique S3 key — lookup + dedupe
```

### Background jobs

```prisma
@@index([status])                // worker: WHERE status = PENDING
@@index([tenantId])
```

---

## Soft Delete

Soft deletion is preferred for business entities.

Entities with `deletedAt` today: Tenant, TenantContract, User, Role, Team, Developer, Project,
ProjectUpdate, Lead, LeadNote, FileAsset, FileFolder, Notification, SupportMessage, TenantNote,
AdminNote.

A soft-deleted row still counts for plain `@@unique` constraints. Where a name must be reusable
after delete, use a partial unique index (above).

Use:

- deletedAt nullable timestamp

Avoid hard deletes unless absolutely necessary.

---

## Storage Accounting

Storage quotas use exact byte values.

- Use `bigint` for all storage size fields
- Never use floating-point GB values for quota accounting

Bad:

- `4.73 GB`

Good:

- `5078792131` bytes

Quota checks compare bytes directly:

```ts
if (
  tenant.storageUsedBytes + uploadSizeBytes >
  subscriptionPlan.maxStorageBytes
) {
  throw new QuotaExceededError();
}
```

- `FileAsset` is the source of truth for stored files
- `Tenant.storageUsedBytes` is a cached aggregate for fast quota checks

See [Storage Accounting Flow](schema.md#storage-accounting-flow) for upload/delete behavior.

---

## Tenant Isolation Rule

Every tenant-owned query must include tenant filter.

Safe example:

```ts
where: {
  tenantId;
}
```

Unsafe example:

```ts
findMany();
```

---
