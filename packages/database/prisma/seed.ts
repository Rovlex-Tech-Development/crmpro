import 'dotenv/config';
import { createHash, randomBytes } from 'node:crypto';
import { faker } from '@faker-js/faker';
import { PrismaPg } from '@prisma/adapter-pg';
import {
  AdminActorType,
  AdminSecurityEventType,
  AuditActorType,
  ContractStatus,
  CustomFieldType,
  FileAssetCategory,
  JobStatus,
  NotificationPreferenceCategory,
  NotificationPriority,
  NotificationStatus,
  NotificationType,
  PaymentFrequency,
  PaymentMethod,
  PipelineCloseType,
  Prisma,
  PrismaClient,
  ProjectUpdateType,
  SecuritySeverity,
  SupportConversationStatus,
  SupportMessageAuthorType,
  TaskOrigin,
  TaskStatus,
  TenantStatus,
} from '@prisma/client';
import * as argon2 from 'argon2';
import {
  AGENT_PERMISSION_KEYS,
  DEFAULT_LEAD_SOURCES,
  DEFAULT_LOST_REASONS,
  DEFAULT_PIPELINE,
  DEFAULT_PIPELINE_STAGES,
  DEFAULT_TENANT_ROLES,
  MANAGER_PERMISSION_KEYS,
  OWNER_PERMISSION_KEYS,
} from '@crmpro/shared/bootstrap';
import { buildPlanSnapshot } from '@crmpro/shared/billing';
import { DEFAULT_WORK_SCHEDULE } from '@crmpro/shared/workflow';
import {
  AGENCY_SOURCE_PROFILES,
  DELIVERY_YEARS,
  DEMO_DEVELOPERS,
  DEMO_PROJECTS,
  OTHER_AGENCIES,
  PLAN_IDS,
  UNIT_TYPES,
  hex,
  type AgencySpec,
  type DemoProject,
  type PlanKey,
} from './demo-catalog';
import { seedDailyStats } from './demo-daily-stats';
import {
  DAY,
  DEMO_HISTORY_DAYS,
  DemoClock,
  HOUR,
  MINUTE,
  PREFERRED_FLOORS,
  generateDemoDataset,
  lognormal,
  writeDemoDataset,
  type DemoAgentProfile,
  type DemoDataset,
  type DemoLeadSummary,
  type DemoProjectProfile,
  type DemoSourceProfile,
  type DemoStage,
} from './demo-dataset';
import {
  computeTodayStreak,
  ensureMonthToDateSales,
  keepTodayOpen,
  shapeAgentStreak,
  shapeAgentToday,
  shapeDealBadges,
  type BadgeUnlock,
} from './demo-shaping';

const GB = 1024n ** 3n;
const MB = 1024n ** 2n;

// ---------------------------------------------------------------------------
// Fixed ids (stable across runs, used in docs and Postman)
// ---------------------------------------------------------------------------

const TENANT_ID = '22222222-2222-4222-8222-222222222201';

const ROLE_IDS = {
  owner: '33333333-3333-4333-8333-333333333301',
  manager: '33333333-3333-4333-8333-333333333302',
  agent: '33333333-3333-4333-8333-333333333303',
} as const;

const DEFAULT_PIPELINE_ID = '44444444-4444-4444-8444-444444444401';
const COMMERCIAL_PIPELINE_ID = '44444444-4444-4444-8444-444444444402';

/** Prime Estates' developers and projects keep the ids of earlier seeds. */
const PRIME_DEVELOPER_IDS: Readonly<Record<string, string>> = {
  nileCrest: '66666666-6666-4666-8666-666666666601',
  meridian: '66666666-6666-4666-8666-666666666602',
  sandstone: '66666666-6666-4666-8666-666666666603',
  lotusRidge: '66666666-6666-4666-8666-666666666604',
  cedarBay: '66666666-6666-4666-8666-666666666605',
  talia: '66666666-6666-4666-8666-666666666606',
};

const PRIME_PROJECT_IDS: Readonly<Record<string, string>> = {
  nileCrestNewCairo: '77777777-7777-4777-8777-777777777701',
  nileCrestWest: '77777777-7777-4777-8777-777777777702',
  wadiLina: '77777777-7777-4777-8777-777777777703',
  meridianHeights: '77777777-7777-4777-8777-777777777704',
  amberwood: '77777777-7777-4777-8777-777777777705',
  sandstoneCity: '77777777-7777-4777-8777-777777777706',
  sandstoneGardens: '77777777-7777-4777-8777-777777777707',
  rawdaPark: '77777777-7777-4777-8777-777777777708',
  lotusRidgePark: '77777777-7777-4777-8777-777777777709',
  cypressWalk: '77777777-7777-4777-8777-777777777710',
  canalDistrict: '77777777-7777-4777-8777-777777777711',
  cedarBayZayed: '77777777-7777-4777-8777-777777777712',
  taliaGardens: '77777777-7777-4777-8777-777777777713',
  eastline: '77777777-7777-4777-8777-777777777714',
};

const ADMIN_ROLE_IDS = {
  superAdmin: '88888888-8888-4888-8888-888888888801',
  support: '88888888-8888-4888-8888-888888888802',
  billing: '88888888-8888-4888-8888-888888888803',
  readonly: '88888888-8888-4888-8888-888888888804',
} as const;

const PLATFORM_ADMIN_IDS = {
  initial: '99999999-9999-4999-8999-999999999901',
  support: '99999999-9999-4999-8999-999999999902',
  billing: '99999999-9999-4999-8999-999999999903',
} as const;

const CONTRACT_IDS = {
  primeEstates: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01',
  /** A prospect's draft, not linked to a workspace yet. */
  prospectDraft: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02',
} as const;

const TEAM_IDS = {
  newCairo: 'dddddddd-dddd-4ddd-8ddd-dddddddddd01',
  westCairo: 'dddddddd-dddd-4ddd-8ddd-dddddddddd02',
  newCapital: 'dddddddd-dddd-4ddd-8ddd-dddddddddd03',
} as const;

const OWNER_ID = '55555555-5555-4555-8555-555555555501';
const MANAGER_ID = '55555555-5555-4555-8555-555555555502';
/** The agent the demo signs in as (agent@primeestates.com). */
const DEMO_AGENT_ID = '55555555-5555-4555-8555-555555555503';
const SECOND_MANAGER_ID = '55555555-5555-4555-8555-555555555504';

// ---------------------------------------------------------------------------
// Plans and permissions
// ---------------------------------------------------------------------------

const SUBSCRIPTION_PLANS = [
  {
    id: PLAN_IDS.starter,
    name: 'Starter',
    description: 'For small agencies getting started with Nomow.',
    isActive: true,
    defaultPrice: 3000,
    currency: 'EGP',
    maxUsers: 5,
    maxStorageBytes: 5n * GB,
    maxLeads: 1000,
    maxProjects: 10,
    featureFlags: {
      analytics: false,
      importExport: false,
      apiAccess: false,
      customBranding: false,
      prioritySupport: false,
    },
  },
  {
    id: PLAN_IDS.growth,
    name: 'Growth',
    description: 'For growing agencies that need more capacity and exports.',
    isActive: true,
    defaultPrice: 8000,
    currency: 'EGP',
    maxUsers: 20,
    maxStorageBytes: 50n * GB,
    maxLeads: 10_000,
    maxProjects: 100,
    featureFlags: {
      analytics: true,
      importExport: true,
      apiAccess: false,
      customBranding: false,
      prioritySupport: false,
    },
  },
  {
    id: PLAN_IDS.enterprise,
    name: 'Enterprise',
    description: 'For large agencies with advanced needs and higher limits.',
    isActive: true,
    defaultPrice: 25_000,
    currency: 'EGP',
    maxUsers: null,
    maxStorageBytes: 500n * GB,
    maxLeads: null,
    maxProjects: null,
    featureFlags: {
      analytics: true,
      importExport: true,
      apiAccess: true,
      customBranding: true,
      prioritySupport: true,
    },
  },
  {
    id: PLAN_IDS.custom,
    name: 'Custom',
    description: 'Manually negotiated plan with custom limits and pricing.',
    isActive: true,
    defaultPrice: null,
    currency: null,
    maxUsers: null,
    maxStorageBytes: null,
    maxLeads: null,
    maxProjects: null,
    featureFlags: {
      analytics: true,
      importExport: true,
      apiAccess: true,
      customBranding: true,
      prioritySupport: true,
    },
  },
] as const;

/** The platform went live before its oldest customer. */
const PLATFORM_AGE_DAYS = 420;

const PERMISSIONS = [
  { key: 'lead.create', description: 'Create new leads' },
  { key: 'lead.read', description: 'View leads' },
  { key: 'lead.update', description: 'Update lead details' },
  { key: 'lead.assign', description: 'Assign leads to team members' },
  { key: 'lead.merge', description: 'Merge duplicate leads into one' },
  { key: 'lead.read-team', description: "View the team's leads and unassigned leads" },
  { key: 'lead.read-all', description: 'View every lead in the organization' },
  { key: 'deal.read', description: 'View deals on won leads' },
  { key: 'deal.write', description: 'Record and update deals on won leads' },
  { key: 'deal.cancel', description: 'Cancel a deal (re-opens the lead)' },
  { key: 'target.read', description: 'View monthly targets' },
  { key: 'target.manage', description: 'Set monthly targets for people and the workspace' },
  { key: 'spend.manage', description: 'Enter monthly marketing spend per lead source' },
  { key: 'team.read', description: 'View teams' },
  { key: 'team.manage', description: 'Create teams and manage membership' },
  { key: 'lead-note.create', description: 'Create lead notes' },
  { key: 'lead-note.read', description: 'View lead notes' },
  { key: 'lead-note.update', description: 'Update lead notes' },
  { key: 'lead-note.delete', description: 'Delete lead notes' },
  { key: 'lead-source.create', description: 'Create lead sources' },
  { key: 'lead-source.read', description: 'View lead sources' },
  { key: 'lead-source.update', description: 'Update lead sources' },
  { key: 'lead-source.delete', description: 'Delete lead sources' },
  { key: 'developer.create', description: 'Create developers' },
  { key: 'developer.read', description: 'View developers' },
  { key: 'developer.update', description: 'Update developers' },
  { key: 'developer.delete', description: 'Delete developers' },
  { key: 'project.create', description: 'Create projects' },
  { key: 'project.read', description: 'View projects' },
  { key: 'project.update', description: 'Update projects' },
  { key: 'project.delete', description: 'Delete projects' },
  { key: 'pipeline.create', description: 'Create pipelines' },
  { key: 'pipeline.read', description: 'View pipelines' },
  { key: 'pipeline.update', description: 'Update pipelines and stages' },
  { key: 'pipeline.delete', description: 'Delete pipelines' },
  { key: 'user.create', description: 'Create users' },
  { key: 'user.read', description: 'View users' },
  { key: 'user.update', description: 'Update users' },
  { key: 'user.manage', description: 'Reset passwords and revoke user sessions' },
  { key: 'role.read', description: 'View roles' },
  { key: 'role.manage', description: 'Manage custom roles and permissions' },
  { key: 'file.upload', description: 'Upload files' },
  { key: 'file.read', description: 'View and download files' },
  { key: 'file.delete', description: 'Delete files' },
  { key: 'file.manage', description: 'Manage all folders and reset folder passwords' },
  { key: 'import-job.create', description: 'Create import jobs' },
  { key: 'import-job.read', description: 'View import jobs' },
  { key: 'export-job.create', description: 'Create export jobs' },
  { key: 'export-job.read', description: 'View export jobs' },
  { key: 'analytics.read', description: 'View analytics dashboard' },
  { key: 'notification.read', description: 'View notifications' },
  { key: 'notification.update', description: 'Mark notifications as read' },
  { key: 'notification.delete', description: 'Delete notifications' },
  { key: 'support.read', description: 'View support conversations' },
  { key: 'support.create', description: 'Create support conversations' },
  { key: 'support.update', description: 'Reply to and update support conversations' },
  { key: 'audit.read', description: 'View business audit logs' },
  { key: 'billing.manage', description: 'Manage billing and subscription' },
  { key: 'settings.read', description: 'View organization settings, plan and usage' },
  { key: 'settings.manage', description: 'Change organization settings and branding' },
] as const;

const ADMIN_PERMISSIONS = [
  { key: 'admin.manage', description: 'Manage platform administrators' },
  { key: 'tenant.read', description: 'View tenants' },
  { key: 'tenant.create', description: 'Create tenants' },
  { key: 'tenant.update', description: 'Update tenants' },
  { key: 'tenant.suspend', description: 'Suspend tenants' },
  { key: 'plan.read', description: 'View subscription plans' },
  { key: 'plan.create', description: 'Create subscription plans' },
  { key: 'plan.update', description: 'Update subscription plans' },
  { key: 'plan.delete', description: 'Delete subscription plans' },
  { key: 'contract.read', description: 'View tenant contracts' },
  { key: 'contract.create', description: 'Create tenant contracts' },
  { key: 'contract.update', description: 'Update tenant contracts' },
  { key: 'contract.terminate', description: 'Terminate tenant contracts' },
  {
    key: 'platform-analytics.read',
    description: 'View platform analytics',
  },
  { key: 'audit.read', description: 'View admin audit logs' },
  { key: 'support.access', description: 'Access support tools' },
] as const;

const ADMIN_ROLES = [
  { id: ADMIN_ROLE_IDS.superAdmin, name: 'SUPER_ADMIN' },
  { id: ADMIN_ROLE_IDS.support, name: 'SUPPORT' },
  { id: ADMIN_ROLE_IDS.billing, name: 'BILLING' },
  { id: ADMIN_ROLE_IDS.readonly, name: 'READONLY' },
] as const;

const SUPPORT_ADMIN_PERMISSION_KEYS = [
  'tenant.read',
  'plan.read',
  'contract.read',
  'audit.read',
  'platform-analytics.read',
  'support.access',
] as const;

const BILLING_ADMIN_PERMISSION_KEYS = [
  'plan.read',
  'plan.update',
  'tenant.read',
  'contract.read',
  'contract.create',
  'contract.update',
  'contract.terminate',
] as const;

const READONLY_ADMIN_PERMISSION_KEYS = [
  'tenant.read',
  'plan.read',
  'contract.read',
  'audit.read',
  'platform-analytics.read',
] as const;

/** Nomow's own team in the admin app (fictional people). */
const PLATFORM_TEAM = [
  { id: PLATFORM_ADMIN_IDS.support, fullName: 'Mariam Fawzy', email: 'mariam.fawzy@nomow.app', roleId: ADMIN_ROLE_IDS.support, joinedDaysAgo: 300 },
  { id: PLATFORM_ADMIN_IDS.billing, fullName: 'Hossam Rizk', email: 'hossam.rizk@nomow.app', roleId: ADMIN_ROLE_IDS.billing, joinedDaysAgo: 250 },
] as const;

// ---------------------------------------------------------------------------
// Prime Estates (the main demo workspace)
// ---------------------------------------------------------------------------

const PRIME = {
  id: TENANT_ID,
  slug: 'prime-estates',
  name: 'Prime Estates',
  /** The workspace is older than the demo history, so jobs read all of it. */
  createdDaysAgo: DEMO_HISTORY_DAYS + 1,
} as const;

/** Demo-only lead sources beyond bootstrap defaults (not used for provisioning). */
const DEMO_EXTRA_LEAD_SOURCE_NAMES = [
  'WhatsApp',
  'Call Center',
  'Walk-in',
  'Instagram Ads',
  'Property Finder',
  'Events & Expos',
] as const;

/**
 * Volume vs. quality per source: ads bring many weak leads, referrals and
 * walk-ins bring few strong ones. Campaigns are [startDaysAgo, endDaysAgo, x].
 */
const DEMO_SOURCE_PROFILES: readonly DemoSourceProfile[] = [
  { name: 'Facebook Ads', volume: 30, quality: 0.6, campaigns: [[26, 18, 2.4], [118, 104, 1.8]] },
  { name: 'Instagram Ads', volume: 9, quality: 0.7, campaigns: [[26, 18, 1.8]] },
  { name: 'Website', volume: 14, quality: 1.05 },
  { name: 'WhatsApp', volume: 12, quality: 1.1 },
  { name: 'Property Finder', volume: 8, quality: 1.25 },
  { name: 'Call Center', volume: 7, quality: 0.9 },
  { name: 'Referral', volume: 7, quality: 2.3 },
  { name: 'Walk-in', volume: 4, quality: 1.9 },
  { name: 'Events & Expos', volume: 3, quality: 1.4, campaigns: [[70, 66, 9]] },
  { name: 'Manual', volume: 6, quality: 1 },
];

/** Fictional team. The role-named emails are the documented demo logins. */
const SAMPLE_USERS = [
  { id: OWNER_ID, name: 'Hesham Lotfy', email: 'owner@primeestates.com', phone: '+201001234567', roleId: ROLE_IDS.owner, joinedAfterDays: 0 },
  { id: MANAGER_ID, name: 'Karim Fathy', email: 'manager@primeestates.com', phone: '+201009876543', roleId: ROLE_IDS.manager, joinedAfterDays: 0.2 },
  { id: DEMO_AGENT_ID, name: 'Nour El-Sayed', email: 'agent@primeestates.com', roleId: ROLE_IDS.agent, joinedAfterDays: 2 },
  { id: SECOND_MANAGER_ID, name: 'Dina Mansour', email: 'dina.mansour@primeestates.com', phone: '+201112345678', roleId: ROLE_IDS.manager, joinedAfterDays: 1 },
  { id: '55555555-5555-4555-8555-555555555505', name: 'Mona Adel', email: 'mona.adel@primeestates.com', roleId: ROLE_IDS.agent, joinedAfterDays: 3 },
  { id: '55555555-5555-4555-8555-555555555506', name: 'Omar Khaled', email: 'omar.khaled@primeestates.com', roleId: ROLE_IDS.agent, joinedAfterDays: 5 },
  { id: '55555555-5555-4555-8555-555555555507', name: 'Yasmin Tarek', email: 'yasmin.tarek@primeestates.com', roleId: ROLE_IDS.agent, joinedAfterDays: 6 },
  { id: '55555555-5555-4555-8555-555555555508', name: 'Ahmed Samir', email: 'ahmed.samir@primeestates.com', roleId: ROLE_IDS.agent, joinedAfterDays: 12 },
  { id: '55555555-5555-4555-8555-555555555509', name: 'Mahmoud Reda', email: 'mahmoud.reda@primeestates.com', roleId: ROLE_IDS.agent, joinedAfterDays: 20 },
  { id: '55555555-5555-4555-8555-555555555510', name: 'Salma Ibrahim', email: 'salma.ibrahim@primeestates.com', roleId: ROLE_IDS.agent, joinedAfterDays: PRIME.createdDaysAgo - 152 },
  { id: '55555555-5555-4555-8555-555555555511', name: 'Hana Mostafa', email: 'hana.mostafa@primeestates.com', roleId: ROLE_IDS.agent, joinedAfterDays: PRIME.createdDaysAgo - 47 },
] as const;

/**
 * Who sells how: capacity = share of routed leads, skill = win-rate
 * multiplier, responseMinutes = typical working minutes to the first call.
 * Hana joined recently; Ahmed is slow and converts poorly — the dashboard
 * should show it.
 */
const DEMO_AGENT_PROFILES: Record<string, Omit<DemoAgentProfile, 'userId'>> = {
  [OWNER_ID]: { capacity: 0.15, skill: 1.5, responseMinutes: 30 },
  [MANAGER_ID]: { capacity: 0.5, skill: 1.35, responseMinutes: 11 },
  [DEMO_AGENT_ID]: { capacity: 1.4, skill: 1.4, responseMinutes: 5 },
  [SECOND_MANAGER_ID]: { capacity: 0.4, skill: 1.2, responseMinutes: 13 },
  '55555555-5555-4555-8555-555555555505': { capacity: 1.25, skill: 1.15, responseMinutes: 8 },
  '55555555-5555-4555-8555-555555555506': { capacity: 1.1, skill: 0.9, responseMinutes: 19 },
  '55555555-5555-4555-8555-555555555507': { capacity: 1.1, skill: 1.25, responseMinutes: 7 },
  '55555555-5555-4555-8555-555555555508': { capacity: 1.0, skill: 0.6, responseMinutes: 75 },
  '55555555-5555-4555-8555-555555555509': { capacity: 0.95, skill: 1.0, responseMinutes: 12 },
  '55555555-5555-4555-8555-555555555510': { capacity: 0.9, skill: 1.05, responseMinutes: 10, joinedDaysAgo: 150 },
  '55555555-5555-4555-8555-555555555511': { capacity: 0.85, skill: 0.85, responseMinutes: 17, joinedDaysAgo: 45 },
};

const PRIME_TEAMS = [
  { id: TEAM_IDS.newCairo, name: 'New Cairo', leaderId: MANAGER_ID, members: [MANAGER_ID, DEMO_AGENT_ID, '55555555-5555-4555-8555-555555555505', '55555555-5555-4555-8555-555555555507'] },
  { id: TEAM_IDS.westCairo, name: 'West Cairo', leaderId: SECOND_MANAGER_ID, members: [SECOND_MANAGER_ID, '55555555-5555-4555-8555-555555555506', '55555555-5555-4555-8555-555555555510'] },
  { id: TEAM_IDS.newCapital, name: 'New Capital', leaderId: '55555555-5555-4555-8555-555555555509', members: ['55555555-5555-4555-8555-555555555509', '55555555-5555-4555-8555-555555555508', '55555555-5555-4555-8555-555555555511'] },
] as const;

/** Monthly marketing spend per source (EGP) — paid channels only. */
const DEMO_MONTHLY_SPEND: Readonly<Record<string, number>> = {
  'Facebook Ads': 180_000,
  'Instagram Ads': 65_000,
  'Property Finder': 45_000,
  Website: 25_000,
  'Events & Expos': 40_000,
  'Call Center': 30_000,
};

const prisma = new PrismaClient({
  adapter: new PrismaPg({
    connectionString: process.env.DATABASE_URL!,
  }),
});

/** The seed's "now": every date is relative to it. */
const NOW = Date.now();
const daysAgo = (days: number) => new Date(NOW - days * DAY);

function initFaker(): void {
  const seed = process.env.SEED_RANDOM_SEED
    ? Number.parseInt(process.env.SEED_RANDOM_SEED, 10)
    : 42_026;
  faker.seed(seed);
  // Dates are relative to today so the 7/30/90-day dashboards are always full.
  faker.setDefaultRefDate(new Date(NOW));
}

function objectKey(tenantId: string, category: string, filename: string): string {
  const safe = filename.toLowerCase().replace(/[^a-z0-9.]+/g, '-');
  return `tenants/${tenantId}/${category.toLowerCase()}/${faker.string.uuid()}/${safe}`;
}

/** Deterministic id for an agency's records: `<prefix>-…-b<agency><kind><n>`. */
function agencyRecordId(prefix: string, agencyIndex: number, kind: number, n: number): string {
  const head = `${prefix}${prefix}`.slice(0, 8);
  const p = prefix.slice(0, 1);
  return `${head}-${p.repeat(4)}-4${p.repeat(3)}-8${p.repeat(3)}-b${hex(agencyIndex)}${hex(kind)}000${hex(n)}00`;
}

function emailFor(name: string, domain: string): string {
  return `${name.toLowerCase().replace(/[^a-z]+/g, '.')}@${domain}`;
}

/** The seed's clock, on the default (Cairo) working hours every demo workspace uses. */
const clockFor = (now = NOW) => new DemoClock(now, DEFAULT_WORK_SCHEDULE);

// ---------------------------------------------------------------------------
// Platform foundation
// ---------------------------------------------------------------------------

async function seedSubscriptionPlans(): Promise<void> {
  const createdAt = daysAgo(PLATFORM_AGE_DAYS);
  for (const plan of SUBSCRIPTION_PLANS) {
    const { id, ...data } = plan;
    await prisma.subscriptionPlan.upsert({
      where: { id },
      create: { ...plan, createdAt },
      update: { ...data, createdAt },
    });
  }
}

async function seedPermissions(): Promise<Map<string, string>> {
  const permissionIds = new Map<string, string>();
  for (const permission of PERMISSIONS) {
    const record = await prisma.permission.upsert({
      where: { key: permission.key },
      create: permission,
      update: { description: permission.description },
    });
    permissionIds.set(permission.key, record.id);
  }
  return permissionIds;
}

async function seedAdminPermissions(): Promise<Map<string, string>> {
  const permissionIds = new Map<string, string>();
  for (const permission of ADMIN_PERMISSIONS) {
    const record = await prisma.adminPermission.upsert({
      where: { key: permission.key },
      create: permission,
      update: { description: permission.description },
    });
    permissionIds.set(permission.key, record.id);
  }
  return permissionIds;
}

async function seedAdminRoles(): Promise<void> {
  for (const role of ADMIN_ROLES) {
    await prisma.adminRole.upsert({
      where: { id: role.id },
      create: { id: role.id, name: role.name, isSystem: true },
      update: { name: role.name, isSystem: true },
    });
  }
}

async function syncAdminRolePermissions(
  roleId: string,
  permissionKeys: readonly string[],
  permissionIds: Map<string, string>,
): Promise<void> {
  const allowedPermissionIds = permissionKeys.map((key) => {
    const id = permissionIds.get(key);
    if (!id) throw new Error(`Unknown admin permission key: ${key}`);
    return id;
  });
  for (const permissionId of allowedPermissionIds) {
    await prisma.adminRolePermission.upsert({
      where: { roleId_permissionId: { roleId, permissionId } },
      create: { roleId, permissionId },
      update: {},
    });
  }
  await prisma.adminRolePermission.deleteMany({
    where: { roleId, permissionId: { notIn: allowedPermissionIds } },
  });
}

async function seedAdminRolePermissions(permissionIds: Map<string, string>): Promise<void> {
  await syncAdminRolePermissions(
    ADMIN_ROLE_IDS.superAdmin,
    ADMIN_PERMISSIONS.map((permission) => permission.key),
    permissionIds,
  );
  await syncAdminRolePermissions(ADMIN_ROLE_IDS.support, SUPPORT_ADMIN_PERMISSION_KEYS, permissionIds);
  await syncAdminRolePermissions(ADMIN_ROLE_IDS.billing, BILLING_ADMIN_PERMISSION_KEYS, permissionIds);
  await syncAdminRolePermissions(ADMIN_ROLE_IDS.readonly, READONLY_ADMIN_PERMISSION_KEYS, permissionIds);
}

async function seedPlatformAdmins(email: string, passwordHash: string): Promise<void> {
  const initial = {
    email,
    passwordHash,
    fullName: 'Sara Mansour',
    roleId: ADMIN_ROLE_IDS.superAdmin,
    isActive: true,
    lastLoginAt: new Date(NOW - 25 * MINUTE),
    createdAt: daysAgo(PLATFORM_AGE_DAYS),
  };
  await prisma.platformAdmin.upsert({
    where: { id: PLATFORM_ADMIN_IDS.initial },
    create: { id: PLATFORM_ADMIN_IDS.initial, ...initial },
    update: initial,
  });
  for (const admin of PLATFORM_TEAM) {
    const data = {
      email: admin.email,
      passwordHash,
      fullName: admin.fullName,
      roleId: admin.roleId,
      isActive: true,
      lastLoginAt: new Date(NOW - faker.number.int({ min: 2, max: 30 }) * HOUR),
      createdAt: daysAgo(admin.joinedDaysAgo),
    };
    await prisma.platformAdmin.upsert({
      where: { id: admin.id },
      create: { id: admin.id, ...data },
      update: data,
    });
  }
}

// ---------------------------------------------------------------------------
// Workspace foundation (any agency)
// ---------------------------------------------------------------------------

interface WorkspaceUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  roleId: string;
  createdAt: Date;
}

interface WorkspaceFoundation {
  id: string;
  slug: string;
  name: string;
  status: TenantStatus;
  planId: string;
  createdAt: Date;
  roleIds: { owner: string; manager: string; agent: string };
  users: WorkspaceUser[];
}

async function syncRolePermissions(
  roleId: string,
  permissionKeys: readonly string[],
  permissionIds: Map<string, string>,
): Promise<void> {
  const allowedPermissionIds = permissionKeys.map((key) => {
    const id = permissionIds.get(key);
    if (!id) throw new Error(`Unknown permission key: ${key}`);
    return id;
  });
  for (const permissionId of allowedPermissionIds) {
    await prisma.rolePermission.upsert({
      where: { roleId_permissionId: { roleId, permissionId } },
      create: { roleId, permissionId },
      update: {},
    });
  }
  await prisma.rolePermission.deleteMany({
    where: { roleId, permissionId: { notIn: allowedPermissionIds } },
  });
}

/**
 * Removes the workspace's CRM data (everything the seed recreates), in an
 * order the foreign keys accept.
 */
async function clearTenantSampleData(tenantId: string): Promise<void> {
  await prisma.userDailyStat.deleteMany({ where: { tenantId } });
  await prisma.userAchievement.deleteMany({ where: { tenantId } });
  await prisma.target.deleteMany({ where: { tenantId } });
  await prisma.sourceSpend.deleteMany({ where: { tenantId } });
  await prisma.deal.deleteMany({ where: { tenantId } });
  await prisma.exportJob.deleteMany({ where: { tenantId } });
  await prisma.importJob.deleteMany({ where: { tenantId } });
  await prisma.apiKey.deleteMany({ where: { tenantId } });
  await prisma.savedView.deleteMany({ where: { tenantId } });
  await prisma.supportConversation.deleteMany({ where: { tenantId } });
  await prisma.tenant.update({ where: { id: tenantId }, data: { logoFileId: null } });
  await prisma.fileAsset.deleteMany({ where: { tenantId } });
  await prisma.fileFolder.updateMany({ where: { tenantId }, data: { parentId: null } });
  await prisma.fileFolder.deleteMany({ where: { tenantId } });
  await prisma.auditLog.deleteMany({ where: { tenantId } });
  await prisma.task.deleteMany({ where: { tenantId } });
  await prisma.interaction.deleteMany({ where: { tenantId } });
  await prisma.projectUpdate.deleteMany({ where: { tenantId } });
  await prisma.lead.deleteMany({ where: { tenantId } });
  await prisma.lostReason.deleteMany({ where: { tenantId } });
  await prisma.notification.deleteMany({ where: { tenantId } });
  await prisma.notificationPreference.deleteMany({ where: { tenantId } });
  await prisma.pipeline.deleteMany({ where: { tenantId } });
  await prisma.leadSource.deleteMany({ where: { tenantId } });
  await prisma.customFieldDefinition.deleteMany({ where: { tenantId } });
  await prisma.project.deleteMany({ where: { tenantId } });
  await prisma.developer.deleteMany({ where: { tenantId } });
  await prisma.user.updateMany({ where: { tenantId }, data: { teamId: null } });
  await prisma.team.deleteMany({ where: { tenantId } });
  await prisma.userSession.deleteMany({ where: { user: { tenantId } } });
  await prisma.userToken.deleteMany({ where: { tenantId } });
  await prisma.tenant.update({ where: { id: tenantId }, data: { storageUsedBytes: 0n } });
}

/**
 * The workspace row, its settings (back to the defaults), roles and users.
 * People and roles the seed does not know (test residue) are removed, so the
 * demo lists only its own team.
 */
async function seedWorkspaceFoundation(
  ws: WorkspaceFoundation,
  permissionIds: Map<string, string>,
  passwordHash: string,
): Promise<void> {
  await prisma.tenant.upsert({
    where: { slug: ws.slug },
    create: {
      id: ws.id,
      name: ws.name,
      slug: ws.slug,
      status: ws.status,
      subscriptionPlanId: ws.planId,
      storageUsedBytes: 0n,
      createdAt: ws.createdAt,
    },
    update: {
      name: ws.name,
      status: ws.status,
      subscriptionPlanId: ws.planId,
      createdAt: ws.createdAt,
      deletedAt: null,
    },
  });
  const settings = {
    countryCode: 'EG',
    timezone: DEFAULT_WORK_SCHEDULE.timeZone,
    currency: 'EGP',
    weekStartsOn: 6,
    workingDays: [...DEFAULT_WORK_SCHEDULE.workingDays],
    workdayStartMinute: DEFAULT_WORK_SCHEDULE.startMinute,
    workdayEndMinute: DEFAULT_WORK_SCHEDULE.endMinute,
    firstContactSlaMinutes: 15,
    escalateAfterMinutes: 30,
    dailyInteractionGoal: 25,
    leaderboardMode: 'TARGET_PERCENT' as const,
  };
  await prisma.tenantSettings.upsert({
    where: { tenantId: ws.id },
    create: { tenantId: ws.id, ...settings },
    update: settings,
  });

  const roles = [
    { id: ws.roleIds.owner, ...DEFAULT_TENANT_ROLES[0], keys: OWNER_PERMISSION_KEYS },
    { id: ws.roleIds.manager, ...DEFAULT_TENANT_ROLES[1], keys: MANAGER_PERMISSION_KEYS },
    { id: ws.roleIds.agent, ...DEFAULT_TENANT_ROLES[2], keys: AGENT_PERMISSION_KEYS },
  ];
  for (const role of roles) {
    const data = {
      tenantId: ws.id,
      name: role.name,
      description: role.description,
      isSystem: true,
      deletedAt: null,
      createdAt: ws.createdAt,
    };
    await prisma.role.upsert({ where: { id: role.id }, create: { id: role.id, ...data }, update: data });
    await syncRolePermissions(role.id, role.keys, permissionIds);
  }

  await clearTenantSampleData(ws.id);

  const emails = ws.users.map((user) => user.email);
  await prisma.user.deleteMany({ where: { tenantId: ws.id, email: { notIn: emails } } });
  for (const user of ws.users) {
    const data = {
      name: user.name,
      roleId: user.roleId,
      phone: user.phone ?? null,
      passwordHash,
      isActive: true,
      deletedAt: null,
      teamId: null,
      invitedAt: null,
      inviteAcceptedAt: null,
      showOnLeaderboard: true,
      createdAt: user.createdAt,
      lastLoginAt: new Date(NOW - faker.number.int({ min: 10, max: 60 * 30 }) * MINUTE),
    };
    await prisma.user.upsert({
      where: { tenantId_email: { tenantId: ws.id, email: user.email } },
      create: { id: user.id, tenantId: ws.id, email: user.email, ...data },
      update: data,
    });
  }
  await prisma.role.deleteMany({
    where: { tenantId: ws.id, id: { notIn: Object.values(ws.roleIds) } },
  });
}

/** The contract in force for the workspace, with the plan as signed at its start. */
async function seedContract(params: {
  id: string;
  tenantId: string | null;
  name: string;
  planId: string;
  price: number;
  method: PaymentMethod;
  frequency: PaymentFrequency;
  startsAt: Date;
  endsAt: Date | null;
  status: ContractStatus;
  autoRenew: boolean;
  discountPercent?: number;
  notes?: string;
  createdAt: Date;
  createdByAdminId: string;
}): Promise<void> {
  if (params.tenantId && params.status === ContractStatus.ACTIVE) {
    // One active contract per workspace (partial unique index).
    await prisma.tenantContract.updateMany({
      where: { tenantId: params.tenantId, status: ContractStatus.ACTIVE, id: { not: params.id } },
      data: { status: ContractStatus.EXPIRED },
    });
  }
  const plan = await prisma.subscriptionPlan.findUniqueOrThrow({ where: { id: params.planId } });
  const data = {
    contractName: params.name,
    planId: params.planId,
    tenantId: params.tenantId,
    agreedPrice: params.price,
    currency: 'EGP',
    paymentMethod: params.method,
    paymentFrequency: params.frequency,
    contractStartAt: params.startsAt,
    contractEndAt: params.endsAt,
    discountPercent: params.discountPercent ?? null,
    autoRenew: params.autoRenew,
    notes: params.notes ?? null,
    status: params.status,
    // Signed contracts carry the plan as signed on the start date (drafts get it on activation).
    planSnapshot:
      params.status === ContractStatus.DRAFT
        ? Prisma.DbNull
        : (buildPlanSnapshot(plan, { agreedPrice: params.price, currency: 'EGP' }, params.startsAt) as unknown as Prisma.InputJsonValue),
    terminatedAt: null,
    terminationMode: null,
    accessEndsAt: null,
    deletedAt: null,
    createdByAdminId: params.createdByAdminId,
    createdAt: params.createdAt,
  };
  await prisma.tenantContract.upsert({
    where: { id: params.id },
    create: { id: params.id, ...data },
    update: data,
  });
}

interface WorkspaceCatalog {
  projects: Array<DemoProjectProfile & { key: string; location: string }>;
  sourceIds: Map<string, string>;
  lostReasons: Map<string, string>;
  pipelines: Array<{ pipelineId: string; stages: DemoStage[] }>;
}

/** Developers, projects, lead sources, lost reasons and pipelines. */
async function seedWorkspaceCatalog(params: {
  tenantId: string;
  createdAt: Date;
  projectKeys: readonly string[];
  developerIds?: Readonly<Record<string, string>>;
  projectIds?: Readonly<Record<string, string>>;
  extraSources?: readonly string[];
  pipelineIds?: { main: string; commercial?: string };
}): Promise<WorkspaceCatalog> {
  const { tenantId } = params;
  const createdAt = new Date(params.createdAt.getTime() + 2 * HOUR);
  const projects = params.projectKeys.map((key) => DEMO_PROJECTS.find((p) => p.key === key)!);
  const developerIds = new Map<string, string>();
  for (const developer of DEMO_DEVELOPERS) {
    if (!projects.some((p) => p.developer === developer.key)) continue;
    const record = await prisma.developer.create({
      data: {
        id: params.developerIds?.[developer.key] ?? faker.string.uuid(),
        tenantId,
        name: developer.name,
        createdAt,
      },
    });
    developerIds.set(developer.key, record.id);
  }
  const profiles: WorkspaceCatalog['projects'] = [];
  for (const project of projects) {
    const record = await prisma.project.create({
      data: {
        id: params.projectIds?.[project.key] ?? faker.string.uuid(),
        tenantId,
        developerId: developerIds.get(project.developer)!,
        name: project.name,
        location: project.location,
        description: project.description,
        isActive: true,
        createdAt,
      },
    });
    profiles.push(toProfile(project, record.id));
  }

  const sourceIds = new Map<string, string>();
  for (const name of [...DEFAULT_LEAD_SOURCES, ...(params.extraSources ?? [])]) {
    const source = await prisma.leadSource.create({ data: { tenantId, name, createdAt } });
    sourceIds.set(name, source.id);
  }

  const lostReasons = new Map<string, string>();
  for (const [index, reason] of DEFAULT_LOST_REASONS.entries()) {
    const record = await prisma.lostReason.create({
      data: {
        tenantId,
        name: reason.name,
        sortOrder: index + 1,
        recyclable: reason.recyclable,
        recycleAfterDays: reason.recycleAfterDays,
      },
    });
    lostReasons.set(reason.name, record.id);
  }

  const pipelines: WorkspaceCatalog['pipelines'] = [];
  const main = await prisma.pipeline.create({
    data: {
      id: params.pipelineIds?.main ?? faker.string.uuid(),
      tenantId,
      name: DEFAULT_PIPELINE.name,
      isDefault: DEFAULT_PIPELINE.isDefault,
      createdAt,
    },
  });
  const stages: DemoStage[] = [];
  for (const [i, def] of DEFAULT_PIPELINE_STAGES.entries()) {
    const stage = await prisma.pipelineStage.create({
      data: {
        tenantId,
        pipelineId: main.id,
        name: def.name,
        color: def.color,
        icon: def.icon,
        sortOrder: i + 1,
        isSystem: def.isClosed,
        isClosed: def.isClosed,
        closeType: def.closeType as PipelineCloseType | null,
        staleAfterDays: def.staleAfterDays,
        stuckAfterDays: def.stuckAfterDays,
      },
    });
    stages.push({ id: stage.id, name: stage.name, isClosed: stage.isClosed, closeType: stage.closeType });
  }
  pipelines.push({ pipelineId: main.id, stages });

  if (params.pipelineIds?.commercial) {
    const commercial = await prisma.pipeline.create({
      data: {
        id: params.pipelineIds.commercial,
        tenantId,
        name: 'Commercial Leasing',
        isDefault: false,
        createdAt,
      },
    });
    const names = ['Inquiry', 'Site Visit', 'Proposal', 'Lease Signed', 'Declined'];
    const commercialStages: DemoStage[] = [];
    for (const [i, name] of names.entries()) {
      const isClosed = name === 'Lease Signed' || name === 'Declined';
      const stage = await prisma.pipelineStage.create({
        data: {
          tenantId,
          pipelineId: commercial.id,
          name,
          color: ['#60a5fa', '#818cf8', '#f59e0b', '#22c55e', '#ef4444'][i],
          icon: ['sparkles', 'map-pin', 'file-text', 'key', 'circle-x'][i],
          sortOrder: i + 1,
          isSystem: isClosed,
          isClosed,
          closeType:
            name === 'Lease Signed' ? PipelineCloseType.WON : name === 'Declined' ? PipelineCloseType.LOST : null,
        },
      });
      commercialStages.push({ id: stage.id, name: stage.name, isClosed: stage.isClosed, closeType: stage.closeType });
    }
    pipelines.push({ pipelineId: commercial.id, stages: commercialStages });
  }

  return { projects: profiles, sourceIds, lostReasons, pipelines };
}

function toProfile(project: DemoProject, id: string): DemoProjectProfile & { key: string; location: string } {
  return {
    id,
    key: project.key,
    name: project.name,
    location: project.location,
    popularity: project.popularity,
    priceMin: project.priceMin,
    priceMax: project.priceMax,
    units: project.units,
    delivery: project.delivery,
  };
}

async function seedUserSessions(userIds: string[]): Promise<void> {
  const refreshHash = await argon2.hash('seed-refresh-token-not-for-login');
  const expiresAt = new Date(NOW + 7 * DAY);
  for (const userId of userIds) {
    await prisma.userSession.create({
      data: {
        userId,
        hashedRefreshToken: refreshHash,
        deviceName: faker.helpers.arrayElement(['Chrome on Windows', 'Safari on iPhone', 'Chrome on Android']),
        ipAddress: faker.internet.ipv4(),
        userAgent: faker.internet.userAgent(),
        expiresAt,
        revokedAt: faker.datatype.boolean({ probability: 0.2 }) ? new Date(NOW - HOUR) : null,
      },
    });
  }
}

// ---------------------------------------------------------------------------
// Prime Estates: settings, files, integrations, notifications
// ---------------------------------------------------------------------------

async function seedTeams(tenantId: string, createdAt: Date): Promise<void> {
  for (const team of PRIME_TEAMS) {
    await prisma.team.create({
      data: { id: team.id, tenantId, name: team.name, leaderUserId: team.leaderId, createdAt },
    });
    await prisma.user.updateMany({
      where: { tenantId, id: { in: [...team.members] } },
      data: { teamId: team.id },
    });
  }
}

const CUSTOM_FIELDS = [
  { key: 'unit_type', label: 'Unit type', type: CustomFieldType.SELECT, options: [...UNIT_TYPES], description: 'The unit the client is asking about.' },
  { key: 'bedrooms', label: 'Bedrooms', type: CustomFieldType.NUMBER, options: null, description: null },
  { key: 'preferred_floor', label: 'Preferred floor', type: CustomFieldType.SELECT, options: [...PREFERRED_FLOORS], description: null },
  { key: 'delivery_year', label: 'Delivery', type: CustomFieldType.SELECT, options: [...DELIVERY_YEARS], description: 'When the client wants to receive the unit.' },
] as const;

async function seedCustomFields(tenantId: string, createdAt: Date): Promise<void> {
  for (const [index, field] of CUSTOM_FIELDS.entries()) {
    await prisma.customFieldDefinition.create({
      data: {
        tenantId,
        key: field.key,
        label: field.label,
        description: field.description,
        type: field.type,
        options: field.options ?? Prisma.DbNull,
        sortOrder: index + 1,
        createdAt: new Date(createdAt.getTime() + index * MINUTE),
      },
    });
  }
}

/** Monthly targets (last 3 months) and marketing spend (last 6), relative to today. */
async function seedTargetsAndSpend(
  tenantId: string,
  ownerId: string,
  sourceIds: Map<string, string>,
): Promise<void> {
  // Targets sit 10–20% above each agent's real pace over the last 90 days,
  // so the demo shows a mix of on-track and behind (spec §2.6).
  const agents = SAMPLE_USERS.filter((u) => u.roleId === ROLE_IDS.agent);
  const since = daysAgo(90);
  const [dealRows, contractRows, interactionRows, visitRows] = await Promise.all([
    prisma.deal.groupBy({ by: ['agentId'], where: { tenantId, reservedAt: { gte: since } }, _count: { _all: true } }),
    prisma.deal.groupBy({ by: ['agentId'], where: { tenantId, contractedAt: { gte: since } }, _sum: { price: true } }),
    prisma.interaction.groupBy({ by: ['userId'], where: { tenantId, occurredAt: { gte: since } }, _count: { _all: true } }),
    prisma.interaction.groupBy({
      by: ['userId'],
      where: { tenantId, occurredAt: { gte: since }, OR: [{ channel: 'SITE_VISIT' }, { outcome: 'VISIT_DONE' }] },
      _count: { _all: true },
    }),
  ]);
  const perMonth = (rows: Array<{ id: string | null; value: number }>, id: string) =>
    (rows.find((row) => row.id === id)?.value ?? 0) / 3;
  const deals90 = dealRows.map((r) => ({ id: r.agentId, value: r._count._all }));
  const revenue90 = contractRows.map((r) => ({ id: r.agentId, value: Number(r._sum.price ?? 0) }));
  const touches90 = interactionRows.map((r) => ({ id: r.userId, value: r._count._all }));
  const visits90 = visitRows.map((r) => ({ id: r.userId, value: r._count._all }));

  const targets: Prisma.TargetCreateManyInput[] = [];
  for (const offset of [-2, -1, 0]) {
    const period = cairoPeriod(offset);
    const sum = { DEALS: 0, REVENUE: 0, COMMISSION: 0, INTERACTIONS: 0, VISITS: 0 };
    for (const agent of agents) {
      const stretch = 1.1 + faker.number.float({ min: 0, max: 0.1 });
      const revenue = Math.max(5_000_000, Math.round((perMonth(revenue90, agent.id) * stretch) / 1_000_000) * 1_000_000);
      const values = {
        DEALS: Math.max(1, Math.round(perMonth(deals90, agent.id) * stretch)),
        REVENUE: revenue,
        COMMISSION: Math.round((revenue * 0.022) / 10_000) * 10_000,
        INTERACTIONS: Math.max(20, Math.round((perMonth(touches90, agent.id) * stretch) / 5) * 5),
        VISITS: Math.max(1, Math.round(perMonth(visits90, agent.id) * stretch)),
      };
      for (const [metric, value] of Object.entries(values) as Array<[keyof typeof sum, number]>) {
        sum[metric] += value;
        targets.push({ tenantId, userId: agent.id, period, metric, value, updatedByUserId: ownerId });
      }
    }
    for (const [metric, value] of Object.entries(sum) as Array<[keyof typeof sum, number]>) {
      targets.push({ tenantId, userId: null, period, metric, value, updatedByUserId: ownerId });
    }
  }
  await prisma.target.createMany({ data: targets });

  // The current month is spent pro rata: on the 1st, a day's worth.
  const { day, daysInMonth } = cairoDayOfMonth();
  const spend: Prisma.SourceSpendCreateManyInput[] = [];
  for (let offset = -5; offset <= 0; offset++) {
    for (const [name, base] of Object.entries(DEMO_MONTHLY_SPEND)) {
      const sourceId = sourceIds.get(name);
      if (!sourceId) continue;
      const swing = 0.8 + faker.number.float({ min: 0, max: 0.4 });
      const share = offset === 0 ? day / daysInMonth : 1;
      spend.push({
        tenantId,
        sourceId,
        period: cairoPeriod(offset),
        amount: Math.max(1_000, Math.round((base * swing * share) / 1_000) * 1_000),
        updatedByUserId: ownerId,
      });
    }
  }
  await prisma.sourceSpend.createMany({ data: spend });
  console.log(`  ${targets.length} targets, ${spend.length} monthly spend rows`);
}

/** "YYYY-MM" of the month `offset` months from now, in Cairo time. */
function cairoPeriod(offset: number): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(new Date(NOW));
  const year = Number(parts.find((p) => p.type === 'year')!.value);
  const month = Number(parts.find((p) => p.type === 'month')!.value) - 1 + offset;
  const d = new Date(Date.UTC(year, month, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

function cairoDayOfMonth(): { day: number; daysInMonth: number } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  }).formatToParts(new Date(NOW));
  const get = (type: string) => Number(parts.find((p) => p.type === type)!.value);
  return { day: get('day'), daysInMonth: new Date(Date.UTC(get('year'), get('month'), 0)).getUTCDate() };
}

interface FileSeedResult {
  totalBytes: bigint;
  imports: Array<{ id: string; filename: string; createdAt: Date; createdBy: string; status: JobStatus; rows: number; failed: number; skipped: number }>;
  exports: Array<{ id: string; createdAt: Date; createdBy: string; rows: number }>;
}

/** Folders with brochures and payment plans, lead attachments, avatars, imports and exports. */
async function seedFiles(params: {
  tenantId: string;
  ownerId: string;
  userIds: string[];
  projects: WorkspaceCatalog['projects'];
  leads: DemoLeadSummary[];
  tenantCreatedAt: Date;
}): Promise<FileSeedResult> {
  const { tenantId, ownerId, userIds, projects, leads } = params;
  const clock = clockFor();
  let totalBytes = 0n;
  const track = async (data: Prisma.FileAssetUncheckedCreateInput): Promise<string> => {
    const file = await prisma.fileAsset.create({ data });
    totalBytes += file.sizeBytes;
    return file.id;
  };
  const pdfSize = (minMb: number, maxMb: number) =>
    BigInt(faker.number.int({ min: minMb * 1000, max: maxMb * 1000 })) * (MB / 1000n);

  for (const userId of userIds) {
    await track({
      tenantId,
      uploadedByUserId: userId,
      avatarForUserId: userId,
      category: FileAssetCategory.AVATAR,
      objectKey: objectKey(tenantId, 'avatars', `${userId}.jpg`),
      originalFilename: 'avatar.jpg',
      mimeType: 'image/jpeg',
      sizeBytes: BigInt(faker.number.int({ min: 50_000, max: 400_000 })),
      createdAt: new Date(params.tenantCreatedAt.getTime() + 3 * DAY),
    });
  }

  const folderAt = (days: number) => new Date(params.tenantCreatedAt.getTime() + days * DAY);
  const folder = async (name: string, days: number) =>
    (await prisma.fileFolder.create({ data: { tenantId, name, createdByUserId: ownerId, createdAt: folderAt(days) } })).id;
  const brochures = await folder('Brochures', 4);
  const paymentPlans = await folder('Payment plans', 4);
  const contracts = await folder('Contracts', 5);
  const creatives = await folder('Marketing creatives', 12);

  for (const project of projects.slice(0, 8)) {
    await track({
      tenantId,
      uploadedByUserId: MANAGER_ID,
      category: FileAssetCategory.PROJECT_BROCHURE,
      projectId: project.id,
      folderId: brochures,
      objectKey: objectKey(tenantId, 'brochures', `${project.name} brochure.pdf`),
      originalFilename: `${project.name} – brochure.pdf`,
      mimeType: 'application/pdf',
      sizeBytes: pdfSize(3, 14),
      createdAt: new Date(clock.before(NOW - faker.number.int({ min: 20, max: 200 }) * DAY, NOW)),
    });
  }
  for (const project of projects.slice(0, 6)) {
    await track({
      tenantId,
      uploadedByUserId: MANAGER_ID,
      category: FileAssetCategory.OTHER,
      projectId: project.id,
      folderId: paymentPlans,
      objectKey: objectKey(tenantId, 'other', `${project.name} payment plan.pdf`),
      originalFilename: `${project.name} – payment plans ${cairoPeriod(0)}.pdf`,
      mimeType: 'application/pdf',
      sizeBytes: pdfSize(0.3, 2),
      createdAt: new Date(clock.before(NOW - faker.number.int({ min: 1, max: 25 }) * DAY, NOW - HOUR)),
    });
  }
  for (const [name, mime] of [
    ['Reservation form template.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
    ['Brokerage agreement template.pdf', 'application/pdf'],
    ['Commission policy 2026.pdf', 'application/pdf'],
  ] as const) {
    await track({
      tenantId,
      uploadedByUserId: ownerId,
      category: FileAssetCategory.OTHER,
      folderId: contracts,
      objectKey: objectKey(tenantId, 'other', name),
      originalFilename: name,
      mimeType: mime,
      sizeBytes: pdfSize(0.1, 1),
      createdAt: folderAt(faker.number.int({ min: 5, max: 60 })),
    });
  }
  for (const project of projects.slice(0, 3)) {
    for (const size of ['1080x1080', '1080x1920']) {
      await track({
        tenantId,
        uploadedByUserId: SECOND_MANAGER_ID,
        category: FileAssetCategory.OTHER,
        folderId: creatives,
        objectKey: objectKey(tenantId, 'other', `${project.name} ad ${size}.jpg`),
        originalFilename: `${project.name} – ad ${size}.jpg`,
        mimeType: 'image/jpeg',
        sizeBytes: BigInt(faker.number.int({ min: 300_000, max: 1_800_000 })),
        createdAt: new Date(clock.before(NOW - faker.number.int({ min: 3, max: 40 }) * DAY, NOW)),
      });
    }
  }

  // Documents on won and late-stage leads.
  const withDocs = leads.filter((l) => l.outcome === 'WON' && l.assignedUserId).slice(-40);
  for (const lead of withDocs) {
    const closedAt = lead.closedAt!.getTime();
    for (const name of faker.helpers.arrayElements(
      ['national-id.pdf', 'reservation-form.pdf', 'payment-plan.pdf', 'unit-layout.pdf', 'bank-transfer-receipt.pdf'],
      { min: 1, max: 2 },
    )) {
      await track({
        tenantId,
        uploadedByUserId: lead.assignedUserId!,
        category: FileAssetCategory.LEAD_ATTACHMENT,
        leadId: lead.id,
        objectKey: objectKey(tenantId, 'attachments', name),
        originalFilename: name,
        mimeType: 'application/pdf',
        sizeBytes: BigInt(faker.number.int({ min: 100_000, max: 2_000_000 })),
        createdAt: new Date(Math.min(closedAt + 30 * MINUTE, NOW - MINUTE)),
      });
    }
  }

  // Imports over the last weeks: named files, mostly clean, one bad file.
  const importPlan = [
    { filename: 'Facebook lead ads – week 47.csv', daysAgo: 3, by: MANAGER_ID, rows: 184, skipped: 9, failed: 0 },
    { filename: 'Website form backlog.csv', daysAgo: 9, by: SECOND_MANAGER_ID, rows: 62, skipped: 4, failed: 0 },
    { filename: 'WhatsApp contacts export.csv', daysAgo: 12, by: MANAGER_ID, rows: 41, skipped: 0, failed: 41, status: JobStatus.FAILED },
    { filename: 'Property Finder leads – October.xlsx', daysAgo: 21, by: MANAGER_ID, rows: 96, skipped: 6, failed: 0 },
    { filename: 'Expo walk-ins – October.csv', daysAgo: 66, by: SECOND_MANAGER_ID, rows: 138, skipped: 11, failed: 0 },
    { filename: 'Old Excel sheet – 2025 leads.xlsx', daysAgo: 230, by: ownerId, rows: 412, skipped: 23, failed: 0 },
  ];
  const imports: FileSeedResult['imports'] = [];
  for (const job of importPlan) {
    const createdAt = new Date(clock.before(NOW - job.daysAgo * DAY, NOW - HOUR));
    const isXlsx = job.filename.endsWith('.xlsx');
    const fileId = await track({
      tenantId,
      uploadedByUserId: job.by,
      category: FileAssetCategory.IMPORT_FILE,
      objectKey: objectKey(tenantId, 'imports', job.filename),
      originalFilename: job.filename,
      mimeType: isXlsx ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' : 'text/csv',
      sizeBytes: BigInt(job.rows * faker.number.int({ min: 180, max: 320 })),
      createdAt,
    });
    const failedJob = job.status === JobStatus.FAILED;
    const record = await prisma.importJob.create({
      data: {
        tenantId,
        createdByUserId: job.by,
        fileAssetId: fileId,
        status: job.status ?? JobStatus.COMPLETED,
        totalRows: job.rows,
        processedRows: failedJob ? 0 : job.rows,
        successfulRows: job.rows - job.skipped - job.failed,
        failedRows: job.failed,
        skippedRows: job.skipped,
        errorSummary: failedJob
          ? [{ row: 0, reason: 'No phone column found. Map a column to Phone and try again.', kind: 'error' }]
          : job.skipped > 0
            ? Array.from({ length: Math.min(job.skipped, 5) }, (_, i) => ({
                row: faker.number.int({ min: 2 + i * 30, max: 31 + i * 30 }),
                reason: 'Phone already belongs to an open lead',
                kind: 'duplicate',
              }))
            : Prisma.DbNull,
        createdAt,
        updatedAt: new Date(createdAt.getTime() + 2 * MINUTE),
        completedAt: new Date(createdAt.getTime() + faker.number.int({ min: 20, max: 110 }) * 1000),
      },
    });
    imports.push({ id: record.id, filename: job.filename, createdAt, createdBy: job.by, status: record.status, rows: job.rows, failed: job.failed, skipped: job.skipped });
  }

  const exportPlan = [
    { filename: 'leads-open-pipeline.xlsx', daysAgo: 2, by: MANAGER_ID, filters: { status: 'OPEN' }, format: 'XLSX' as const },
    { filename: 'leads-won-last-month.csv', daysAgo: 16, by: ownerId, filters: { stage: 'Won' }, format: 'CSV' as const },
    { filename: 'leads-facebook-ads.csv', daysAgo: 33, by: SECOND_MANAGER_ID, filters: { source: 'Facebook Ads' }, format: 'CSV' as const },
  ];
  const exports: FileSeedResult['exports'] = [];
  for (const job of exportPlan) {
    const createdAt = new Date(clock.before(NOW - job.daysAgo * DAY, NOW - HOUR));
    const rows = faker.number.int({ min: 60, max: 420 });
    const fileId = await track({
      tenantId,
      uploadedByUserId: job.by,
      category: FileAssetCategory.EXPORT_FILE,
      objectKey: objectKey(tenantId, 'exports', job.filename),
      originalFilename: job.filename,
      mimeType: job.format === 'XLSX' ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' : 'text/csv',
      sizeBytes: BigInt(rows * faker.number.int({ min: 220, max: 380 })),
      createdAt,
    });
    const record = await prisma.exportJob.create({
      data: {
        tenantId,
        createdByUserId: job.by,
        fileAssetId: fileId,
        exportType: 'LEADS',
        format: job.format,
        filters: job.filters,
        status: JobStatus.COMPLETED,
        progress: 100,
        rowCount: rows,
        createdAt,
        updatedAt: new Date(createdAt.getTime() + MINUTE),
        completedAt: new Date(createdAt.getTime() + faker.number.int({ min: 5, max: 40 }) * 1000),
      },
    });
    exports.push({ id: record.id, createdAt, createdBy: job.by, rows });
  }

  return { totalBytes, imports, exports };
}

/** Integrations: a website form and a Zapier key in use, and an old one revoked. */
async function seedApiKeys(tenantId: string, sourceIds: Map<string, string>): Promise<Array<{ id: string; name: string; prefix: string; createdAt: Date; revokedAt: Date | null }>> {
  const plan = [
    { name: 'Website contact form', source: 'Website', createdDaysAgo: 64, lastUsedMinutesAgo: 115, revokedDaysAgo: null },
    { name: 'Zapier – Meta lead ads', source: 'Facebook Ads', createdDaysAgo: 41, lastUsedMinutesAgo: 22, revokedDaysAgo: null },
    { name: 'Old landing page', source: 'Website', createdDaysAgo: 170, lastUsedMinutesAgo: 22 * 24 * 60, revokedDaysAgo: 20 },
  ];
  const keys = [];
  for (const key of plan) {
    // A random key nobody knows: only its hash is stored, as the API does.
    const raw = `crm_live_${randomBytes(32).toString('base64url')}`;
    const record = await prisma.apiKey.create({
      data: {
        tenantId,
        name: key.name,
        prefix: raw.slice(0, 'crm_live_'.length + 4),
        keyHash: createHash('sha256').update(raw).digest('hex'),
        sourceId: sourceIds.get(key.source) ?? null,
        lastUsedAt: new Date(NOW - key.lastUsedMinutesAgo * MINUTE),
        createdByUserId: OWNER_ID,
        revokedAt: key.revokedDaysAgo === null ? null : daysAgo(key.revokedDaysAgo),
        createdAt: daysAgo(key.createdDaysAgo),
      },
    });
    keys.push({ id: record.id, name: record.name, prefix: record.prefix, createdAt: record.createdAt, revokedAt: record.revokedAt });
  }
  return keys;
}

interface SeededProjectUpdate {
  id: string;
  projectId: string;
  projectName: string;
  type: ProjectUpdateType;
  title: string;
  message: string;
  createdAt: Date;
}

/** Project news on what the demo agent sells, the newest a price change. */
async function seedProjectUpdates(tenantId: string, ds: DemoDataset): Promise<SeededProjectUpdate[]> {
  const counts = new Map<string, number>();
  for (const ctx of ds.leads) {
    if (ctx.row.assignedUserId !== DEMO_AGENT_ID || ctx.summary.outcome !== 'OPEN') continue;
    for (const projectId of ctx.projectIds) counts.set(projectId, (counts.get(projectId) ?? 0) + 1);
  }
  const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id);
  const projectName = (id: string) => ds.leads.find((l) => l.mainProject.id === id)?.mainProject.name
    ?? DEMO_PROJECTS.find((p) => PRIME_PROJECT_IDS[p.key] === id)?.name ?? 'Project';
  const clock = ds.clock;
  const plan = [
    {
      type: ProjectUpdateType.PRICE_CHANGE,
      title: 'New price list: +7% from Sunday',
      body: 'Prices of all remaining phase 2 units go up 7% from Sunday. Reservations paid before Saturday 6 PM keep the current price list. The updated sheet is in Files › Payment plans.',
      at: clock.before(NOW - 26 * HOUR, NOW - 3 * HOUR),
    },
    {
      type: ProjectUpdateType.NEW_PHASE,
      title: 'Phase 3 launch: garden apartments',
      body: 'Expressions of interest open this week with a refundable 100,000 EGP deposit. 10% down, 8 years. Launch event on Thursday at the sales center.',
      at: clock.before(NOW - 4 * DAY, NOW - DAY),
    },
    {
      type: ProjectUpdateType.AVAILABILITY,
      title: 'Only 6 townhouses left in phase 1',
      body: 'The developer confirmed 6 townhouses left in phase 1, all with delivery in 2027. Call your hot leads before the weekend.',
      at: clock.before(NOW - 9 * DAY, NOW - 5 * DAY),
    },
  ];
  const updates: SeededProjectUpdate[] = [];
  for (const [index, item] of plan.entries()) {
    const projectId = ranked[index];
    if (!projectId) break;
    const record = await prisma.projectUpdate.create({
      data: {
        tenantId,
        projectId,
        authorUserId: MANAGER_ID,
        type: item.type,
        title: item.title,
        body: item.body,
        createdAt: new Date(item.at),
        updatedAt: new Date(item.at),
      },
    });
    updates.push({
      id: record.id,
      projectId,
      projectName: projectName(projectId),
      type: item.type,
      title: item.title,
      message: item.body.length > 200 ? `${item.body.slice(0, 197)}…` : item.body,
      createdAt: record.createdAt,
    });
  }

  // Everyone selling the project hears about it (as the API fans out).
  const notifications: Prisma.NotificationCreateManyInput[] = [];
  for (const update of updates) {
    const sellers = new Set<string>();
    for (const ctx of ds.leads) {
      if (!ctx.row.assignedUserId) continue;
      if (ctx.summary.outcome === 'OPEN' && ctx.projectIds.includes(update.projectId)) sellers.add(ctx.row.assignedUserId);
    }
    for (const deal of ds.deals) {
      if (deal.projectId === update.projectId && deal.agentId) sellers.add(deal.agentId);
    }
    sellers.delete(MANAGER_ID);
    const fresh = NOW - update.createdAt.getTime() < 2 * DAY;
    for (const recipientUserId of sellers) {
      notifications.push({
        tenantId,
        recipientUserId,
        type: NotificationType.PROJECT_UPDATE,
        title: `${update.projectName}: ${update.title}`,
        message: update.message,
        priority: update.type === ProjectUpdateType.PRICE_CHANGE || update.type === ProjectUpdateType.AVAILABILITY
          ? NotificationPriority.HIGH
          : NotificationPriority.NORMAL,
        status: fresh && recipientUserId === DEMO_AGENT_ID ? NotificationStatus.UNREAD : NotificationStatus.READ,
        readAt: fresh && recipientUserId === DEMO_AGENT_ID ? null : new Date(update.createdAt.getTime() + 2 * HOUR),
        metadata: {
          projectId: update.projectId,
          projectName: update.projectName,
          updateId: update.id,
          updateType: update.type,
          title: update.title,
          message: update.message,
          href: `/projects?id=${update.projectId}`,
        },
        createdByUserId: MANAGER_ID,
        dedupeKey: `project-update:${update.id}:PROJECT_UPDATE:${recipientUserId}`,
        createdAt: new Date(update.createdAt.getTime() + MINUTE),
      });
    }
  }
  await prisma.notification.createMany({ data: notifications });
  return updates;
}

/**
 * A plausible audit trail: people act within their permissions (the owner
 * runs roles, users, fields and keys; managers import, export, assign and post
 * project news; agents record their deals).
 */
async function seedAuditLogs(params: {
  tenantId: string;
  tenantCreatedAt: Date;
  ds: DemoDataset;
  files: FileSeedResult;
  apiKeys: Awaited<ReturnType<typeof seedApiKeys>>;
  projectUpdates: SeededProjectUpdate[];
}): Promise<number> {
  const { tenantId, ds, files } = params;
  const clock = ds.clock;
  const logs: Prisma.AuditLogCreateManyInput[] = [];
  const at = (t: number) => new Date(clock.before(t, NOW - MINUTE));
  const add = (
    actorUserId: string | null,
    action: string,
    entityType: string,
    entityId: string | null,
    metadata: Record<string, unknown>,
    when: Date,
  ) =>
    logs.push({
      tenantId,
      actorType: actorUserId ? AuditActorType.USER : AuditActorType.SYSTEM,
      actorUserId,
      action,
      entityType,
      entityId,
      metadata: metadata as Prisma.InputJsonValue,
      createdAt: when,
    });
  const start = params.tenantCreatedAt.getTime();

  for (const user of SAMPLE_USERS) {
    if (user.id === OWNER_ID) continue;
    const roleName = user.roleId === ROLE_IDS.manager ? 'Manager' : 'Agent';
    const joined = start + user.joinedAfterDays * DAY;
    if (user.id === '55555555-5555-4555-8555-555555555511') {
      add(OWNER_ID, 'USER_INVITED', 'User', user.id, { fullName: user.name, email: user.email, roleName }, at(joined));
      add(user.id, 'USER_INVITE_ACCEPTED', 'User', user.id, { fullName: user.name }, at(joined + 3 * HOUR));
    } else {
      add(OWNER_ID, 'USER_CREATED', 'User', user.id, { fullName: user.name, email: user.email, roleName }, at(joined));
    }
  }
  add(OWNER_ID, 'ROLE_PERMISSIONS_UPDATED', 'Role', ROLE_IDS.agent, { name: 'Agent', added: ['deal.write'] }, at(start + 9 * DAY));
  add(OWNER_ID, 'USER_ROLE_CHANGED', 'User', SECOND_MANAGER_ID, { fullName: 'Dina Mansour', previousRoleName: 'Agent', newRoleName: 'Manager' }, at(start + 60 * DAY));
  for (const team of PRIME_TEAMS) {
    add(OWNER_ID, 'TEAM_CREATED', 'Team', team.id, { name: team.name }, at(start + 14 * DAY));
  }
  for (const field of CUSTOM_FIELDS) {
    add(OWNER_ID, 'CUSTOM_FIELD_CREATED', 'CustomFieldDefinition', null, { name: field.label, key: field.key }, at(NOW - 100 * DAY));
  }
  for (const key of params.apiKeys) {
    add(OWNER_ID, 'API_KEY_CREATED', 'ApiKey', key.id, { name: key.name, prefix: key.prefix }, key.createdAt);
    if (key.revokedAt) add(OWNER_ID, 'API_KEY_REVOKED', 'ApiKey', key.id, { name: key.name, prefix: key.prefix }, key.revokedAt);
  }
  // Targets are set just before each month; last months' spend is entered at month end.
  const monthStart = clock.dayStart(NOW) - (cairoDayOfMonth().day - 1) * DAY;
  for (const offset of [-2, -1, 0]) {
    const period = cairoPeriod(offset);
    const first = monthStart + offset * 30.4 * DAY;
    add(OWNER_ID, 'TARGETS_UPDATED', 'Target', null, { name: `Targets ${period}`, period }, at(first - 2 * DAY));
    if (offset < 0) {
      add(OWNER_ID, 'SOURCE_SPEND_UPDATED', 'SourceSpend', null, { name: `Marketing spend ${period}`, period }, at(first + 28 * DAY));
    }
  }
  for (const job of files.imports) {
    add(job.createdBy, 'IMPORT_STARTED', 'ImportJob', job.id, { filename: job.filename }, job.createdAt);
    add(null, 'IMPORT_COMPLETED', 'ImportJob', job.id, {
      filename: job.filename,
      totalRows: job.rows,
      successfulRows: job.rows - job.failed - job.skipped,
      failedRows: job.failed,
      skippedRows: job.skipped,
      status: job.status,
    }, new Date(job.createdAt.getTime() + MINUTE));
  }
  for (const job of files.exports) {
    add(job.createdBy, 'EXPORT_STARTED', 'ExportJob', job.id, {}, job.createdAt);
    add(null, 'EXPORT_COMPLETED', 'ExportJob', job.id, { rowCount: job.rows }, new Date(job.createdAt.getTime() + MINUTE));
  }
  for (let week = 0; week < 10; week++) {
    const manager = week % 2 === 0 ? MANAGER_ID : SECOND_MANAGER_ID;
    add(manager, 'BULK_LEAD_ASSIGNED', 'LeadBulkAction', null, {
      actionType: 'assign',
      leadCount: faker.number.int({ min: 6, max: 28 }),
      detail: 'Distributed new leads to the team',
    }, at(NOW - (week * 7 + faker.number.int({ min: 0, max: 5 })) * DAY));
  }
  for (const update of params.projectUpdates) {
    add(MANAGER_ID, 'PROJECT_UPDATE_POSTED', 'ProjectUpdate', update.id, {
      name: update.title,
      projectId: update.projectId,
      projectName: update.projectName,
      type: update.type,
    }, update.createdAt);
  }
  // Deals of the last 30 days, recorded by the agent who closed them.
  const leadName = new Map(ds.leads.map((ctx) => [ctx.row.id, ctx.row.fullName]));
  for (const deal of ds.deals) {
    if (!deal.agentId) continue;
    const reservedAt = new Date(deal.reservedAt!).getTime();
    if (reservedAt > NOW - 30 * DAY) {
      add(deal.agentId, 'DEAL_RESERVED', 'Deal', deal.id, { name: leadName.get(deal.leadId) ?? 'Lead', price: Number(deal.price) }, new Date(reservedAt + 2 * MINUTE));
    }
    const contractedAt = deal.contractedAt ? new Date(deal.contractedAt).getTime() : null;
    if (contractedAt && contractedAt > NOW - 30 * DAY) {
      add(deal.agentId, 'DEAL_CONTRACTED', 'Deal', deal.id, { name: leadName.get(deal.leadId) ?? 'Lead', price: Number(deal.price) }, new Date(contractedAt));
    }
  }
  await prisma.auditLog.createMany({ data: logs });
  return logs.length;
}

async function seedNotificationPreferences(tenantId: string, userIds: string[]): Promise<void> {
  const data: Prisma.NotificationPreferenceCreateManyInput[] = [];
  for (const userId of userIds) {
    for (const category of Object.values(NotificationPreferenceCategory)) {
      data.push({ tenantId, userId, category, enabled: true });
    }
  }
  await prisma.notificationPreference.createMany({ data });
}

/** Assignment and win notifications that match the generated leads (one per lead and person). */
async function seedLeadNotifications(tenantId: string, ds: DemoDataset): Promise<void> {
  const data: Prisma.NotificationCreateManyInput[] = [];
  const seen = new Set<string>();
  for (const ctx of ds.leads) {
    const lead = ctx.row;
    const assignedAt = lead.assignedAt ? new Date(lead.assignedAt).getTime() : null;
    if (lead.assignedUserId && assignedAt && NOW - assignedAt < 4 * DAY) {
      const fresh = NOW - assignedAt < DAY;
      data.push({
        tenantId,
        recipientUserId: lead.assignedUserId,
        type: NotificationType.LEAD_ASSIGNED,
        title: 'New Lead Assigned',
        message: `A new lead has been assigned to you: ${lead.fullName}.`,
        priority: NotificationPriority.HIGH,
        status: fresh ? NotificationStatus.UNREAD : NotificationStatus.READ,
        metadata: { leadId: lead.id, leadName: lead.fullName },
        createdByUserId: MANAGER_ID,
        createdAt: new Date(assignedAt + 20 * 1000),
        readAt: fresh ? null : new Date(assignedAt + 40 * MINUTE),
      });
    }
    const closedAt = ctx.summary.closedAt?.getTime();
    if (ctx.summary.outcome === 'WON' && closedAt && NOW - closedAt < 4 * DAY) {
      for (const recipientUserId of new Set([OWNER_ID, MANAGER_ID, lead.assignedUserId ?? OWNER_ID])) {
        const key = `${lead.id}:${recipientUserId}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const fresh = NOW - closedAt < 2 * DAY;
        data.push({
          tenantId,
          recipientUserId,
          type: NotificationType.LEAD_WON,
          title: 'Lead Won',
          message: `${lead.fullName} has been marked as won.`,
          priority: NotificationPriority.HIGH,
          status: fresh ? NotificationStatus.UNREAD : NotificationStatus.READ,
          metadata: { leadId: lead.id, leadName: lead.fullName },
          createdByUserId: lead.assignedUserId ?? MANAGER_ID,
          dedupeKey: `lead:${lead.id}:LEAD_WON:${recipientUserId}`,
          createdAt: new Date(closedAt),
          readAt: fresh ? null : new Date(closedAt + 3 * HOUR),
        });
      }
    }
  }
  await prisma.notification.createMany({ data });
}

/**
 * The rest of the demo agent's bell: a task from the manager, a reminder, an
 * overdue step, the badge; plus the owner's and manager's job and security
 * notices. Tasks are marked as notified so the reminder job does not repeat them.
 */
async function seedPeopleNotifications(tenantId: string, files: FileSeedResult, badge: BadgeUnlock | null): Promise<void> {
  const data: Prisma.NotificationCreateManyInput[] = [];
  const tasks = await prisma.task.findMany({
    where: { tenantId, assigneeId: DEMO_AGENT_ID, status: TaskStatus.OPEN, leadId: { not: null } },
    orderBy: { dueAt: 'asc' },
    select: { id: true, title: true, dueAt: true, lead: { select: { id: true, fullName: true } } },
  });
  const overdue = tasks.filter((t) => t.dueAt.getTime() < NOW && t.title !== 'First call — new lead').at(-1);
  const dueSoon = tasks.find((t) => t.dueAt.getTime() > NOW);
  const tomorrow = tasks.find((t) => t.dueAt.getTime() > NOW + 12 * HOUR && t.id !== dueSoon?.id);
  const taskMeta = (t: (typeof tasks)[number]) => ({
    taskId: t.id,
    taskTitle: t.title,
    dueAt: t.dueAt.toISOString(),
    leadId: t.lead?.id ?? null,
    leadName: t.lead?.fullName ?? null,
  });

  if (tomorrow) {
    const title = 'Send the updated price list';
    await prisma.task.update({
      where: { id: tomorrow.id },
      data: { title, createdByUserId: MANAGER_ID, origin: TaskOrigin.MANAGER, createdAt: new Date(NOW - 3 * HOUR) },
    });
    data.push({
      tenantId,
      recipientUserId: DEMO_AGENT_ID,
      type: NotificationType.TASK_ASSIGNED,
      title: 'New task',
      message: `${title} for ${tomorrow.lead?.fullName} was added to your day.`,
      priority: NotificationPriority.NORMAL,
      status: NotificationStatus.UNREAD,
      metadata: { ...taskMeta(tomorrow), taskTitle: title },
      createdByUserId: MANAGER_ID,
      createdAt: new Date(NOW - 3 * HOUR),
    });
  }
  if (overdue) {
    await prisma.task.update({ where: { id: overdue.id }, data: { overdueNotifiedAt: new Date(overdue.dueAt.getTime() + 5 * MINUTE) } });
    data.push({
      tenantId,
      recipientUserId: DEMO_AGENT_ID,
      type: NotificationType.TASK_OVERDUE,
      title: 'Overdue',
      message: `${overdue.title} for ${overdue.lead?.fullName} is overdue.`,
      priority: NotificationPriority.HIGH,
      status: NotificationStatus.UNREAD,
      metadata: taskMeta(overdue),
      dedupeKey: `task:${overdue.id}:TASK_OVERDUE:${DEMO_AGENT_ID}:${overdue.dueAt.toISOString()}`,
      createdAt: new Date(Math.min(overdue.dueAt.getTime() + 5 * MINUTE, NOW - MINUTE)),
    });
  }
  // The reminder job sends "Due soon" 15 minutes ahead; later ones it sends itself during the demo.
  if (dueSoon && dueSoon.dueAt.getTime() - NOW <= 15 * MINUTE) {
    const sentAt = new Date(dueSoon.dueAt.getTime() - 15 * MINUTE);
    await prisma.task.update({ where: { id: dueSoon.id }, data: { reminderSentAt: sentAt } });
    data.push({
      tenantId,
      recipientUserId: DEMO_AGENT_ID,
      type: NotificationType.TASK_DUE,
      title: 'Due soon',
      message: `${dueSoon.title} for ${dueSoon.lead?.fullName} is due soon.`,
      priority: NotificationPriority.HIGH,
      status: NotificationStatus.UNREAD,
      metadata: taskMeta(dueSoon),
      dedupeKey: `task:${dueSoon.id}:TASK_DUE:${DEMO_AGENT_ID}:${dueSoon.dueAt.toISOString()}`,
      createdAt: sentAt,
    });
  }
  if (badge) {
    const fresh = NOW - badge.unlockedAt.getTime() < 2 * DAY;
    data.push({
      tenantId,
      recipientUserId: DEMO_AGENT_ID,
      type: NotificationType.ACHIEVEMENT,
      title: `Badge unlocked: ${badge.name}`,
      message: `You reached "${badge.label}". See all your badges on My performance.`,
      priority: NotificationPriority.NORMAL,
      status: fresh ? NotificationStatus.UNREAD : NotificationStatus.READ,
      readAt: fresh ? null : new Date(badge.unlockedAt.getTime() + HOUR),
      metadata: { badgeKey: badge.key, badgeName: badge.name, level: badge.level, levelLabel: badge.label, href: '/performance' },
      dedupeKey: `achievement:${badge.key}-${badge.level}:ACHIEVEMENT:${DEMO_AGENT_ID}`,
      createdAt: new Date(Math.min(badge.unlockedAt.getTime() + 2 * MINUTE, NOW - MINUTE)),
    });
  }

  const latestImport = files.imports.find((job) => job.status === JobStatus.COMPLETED);
  if (latestImport) {
    data.push({
      tenantId,
      recipientUserId: latestImport.createdBy,
      type: NotificationType.IMPORT_COMPLETED,
      title: 'Import Completed',
      message: `Your import job completed with ${latestImport.rows - latestImport.skipped} successful row(s).`,
      priority: NotificationPriority.NORMAL,
      status: NotificationStatus.READ,
      readAt: new Date(latestImport.createdAt.getTime() + 10 * MINUTE),
      metadata: { importJobId: latestImport.id, successfulRows: latestImport.rows - latestImport.skipped, failedRows: 0 },
      createdByUserId: latestImport.createdBy,
      createdAt: new Date(latestImport.createdAt.getTime() + 2 * MINUTE),
    });
  }
  const latestExport = files.exports[0];
  if (latestExport) {
    data.push({
      tenantId,
      recipientUserId: latestExport.createdBy,
      type: NotificationType.EXPORT_COMPLETED,
      title: 'Export Completed',
      message: `Your export job completed with ${latestExport.rows} row(s).`,
      priority: NotificationPriority.NORMAL,
      status: NotificationStatus.UNREAD,
      metadata: { exportJobId: latestExport.id, rowCount: latestExport.rows, exportType: 'LEADS' },
      createdByUserId: latestExport.createdBy,
      createdAt: new Date(latestExport.createdAt.getTime() + MINUTE),
    });
  }
  data.push({
    tenantId,
    recipientUserId: OWNER_ID,
    type: NotificationType.SECURITY,
    title: 'Security Alert',
    message: 'New sign-in to your account from Safari on iPhone.',
    priority: NotificationPriority.CRITICAL,
    status: NotificationStatus.READ,
    readAt: new Date(NOW - 20 * HOUR),
    metadata: { deviceName: 'Safari on iPhone', message: 'New sign-in to your account from Safari on iPhone.' },
    createdByUserId: OWNER_ID,
    createdAt: new Date(NOW - 21 * HOUR),
  });
  await prisma.notification.createMany({ data });
}

/** The badge levels the demo agent reached, as the achievements job would store them. */
async function seedAchievements(tenantId: string, badges: BadgeUnlock[]): Promise<void> {
  await prisma.userAchievement.createMany({
    data: badges.map((badge) => ({
      tenantId,
      userId: DEMO_AGENT_ID,
      key: badge.key,
      level: badge.level,
      value: badge.value,
      unlockedAt: badge.unlockedAt,
    })),
  });
}

// ---------------------------------------------------------------------------
// Workspaces
// ---------------------------------------------------------------------------

async function seedPrimeEstates(
  permissionIds: Map<string, string>,
  passwordHash: string,
): Promise<{ createdAt: Date; leads: number }> {
  const createdAt = daysAgo(PRIME.createdDaysAgo);
  await seedWorkspaceFoundation(
    {
      id: PRIME.id,
      slug: PRIME.slug,
      name: PRIME.name,
      status: TenantStatus.ACTIVE,
      planId: PLAN_IDS.enterprise,
      createdAt,
      roleIds: ROLE_IDS,
      users: SAMPLE_USERS.map((user) => ({
        id: user.id,
        name: user.name,
        email: user.email,
        phone: 'phone' in user ? user.phone : undefined,
        roleId: user.roleId,
        createdAt: new Date(createdAt.getTime() + user.joinedAfterDays * DAY + HOUR),
      })),
    },
    permissionIds,
    passwordHash,
  );
  // The Enterprise plan includes API access (Settings › Integrations).
  const clock = clockFor();
  const contractStart = new Date(clock.dayStart(createdAt.getTime()));
  await seedContract({
    id: CONTRACT_IDS.primeEstates,
    tenantId: PRIME.id,
    name: 'Prime Estates – Enterprise (annual)',
    planId: PLAN_IDS.enterprise,
    price: 18_500,
    method: PaymentMethod.BANK_TRANSFER,
    frequency: PaymentFrequency.MONTHLY,
    startsAt: contractStart,
    endsAt: new Date(Date.UTC(contractStart.getUTCFullYear() + 1, contractStart.getUTCMonth(), contractStart.getUTCDate(), contractStart.getUTCHours())),
    status: ContractStatus.ACTIVE,
    autoRenew: true,
    createdAt: new Date(createdAt.getTime() - 2 * DAY),
    createdByAdminId: PLATFORM_ADMIN_IDS.billing,
  });

  const userIds = SAMPLE_USERS.map((user) => user.id as string);
  await seedUserSessions(userIds);

  const catalog = await seedWorkspaceCatalog({
    tenantId: PRIME.id,
    createdAt,
    projectKeys: Object.keys(PRIME_PROJECT_IDS),
    developerIds: PRIME_DEVELOPER_IDS,
    projectIds: PRIME_PROJECT_IDS,
    extraSources: DEMO_EXTRA_LEAD_SOURCE_NAMES,
    pipelineIds: { main: DEFAULT_PIPELINE_ID, commercial: COMMERCIAL_PIPELINE_ID },
  });
  await seedTeams(PRIME.id, new Date(createdAt.getTime() + 14 * DAY));
  await seedCustomFields(PRIME.id, daysAgo(100));

  const ds = generateDemoDataset({
    tenantId: PRIME.id,
    ownerId: OWNER_ID,
    managerIds: [MANAGER_ID, SECOND_MANAGER_ID],
    agents: SAMPLE_USERS.map((u) => ({ userId: u.id, ...DEMO_AGENT_PROFILES[u.id] })),
    sources: DEMO_SOURCE_PROFILES.map((profile) => ({ ...profile, id: catalog.sourceIds.get(profile.name)! })),
    projects: catalog.projects,
    lostReasons: catalog.lostReasons,
    userNames: new Map(SAMPLE_USERS.map((u) => [u.id as string, u.name as string])),
    schedule: DEFAULT_WORK_SCHEDULE,
    now: NOW,
    customFields: true,
    pipelines: [
      { ...catalog.pipelines[0], targetLeads: 700, historyDays: DEMO_HISTORY_DAYS },
      { ...catalog.pipelines[1], targetLeads: 45, historyDays: 120 },
    ],
  });

  // The first screens of the demo: a badge just unlocked, this month's
  // sales, the agent's day and streak.
  const badges = shapeDealBadges(ds, DEMO_AGENT_ID, {
    referralSourceId: catalog.sourceIds.get('Referral')!,
    otherSourceId: catalog.sourceIds.get('Walk-in')!,
    sourceNames: new Map([...catalog.sourceIds].map(([name, id]) => [id, name])),
  });
  const month = ensureMonthToDateSales(ds, { wins: 6, contracts: 4, focusAgentId: DEMO_AGENT_ID });
  const touchesToday = shapeAgentToday(ds, DEMO_AGENT_ID);
  shapeAgentStreak(ds, DEMO_AGENT_ID, 4);
  keepTodayOpen(ds, DEMO_AGENT_ID);
  const streak = computeTodayStreak(ds, DEMO_AGENT_ID, ds.clock.dayStart(NOW));

  const leads = await writeDemoDataset(prisma, ds);
  await seedTargetsAndSpend(PRIME.id, OWNER_ID, catalog.sourceIds);

  const files = await seedFiles({
    tenantId: PRIME.id,
    ownerId: OWNER_ID,
    userIds,
    projects: catalog.projects,
    leads,
    tenantCreatedAt: createdAt,
  });
  const apiKeys = await seedApiKeys(PRIME.id, catalog.sourceIds);
  const projectUpdates = await seedProjectUpdates(PRIME.id, ds);
  const auditCount = await seedAuditLogs({
    tenantId: PRIME.id,
    tenantCreatedAt: createdAt,
    ds,
    files,
    apiKeys,
    projectUpdates,
  });
  await seedNotificationPreferences(PRIME.id, userIds);
  await seedLeadNotifications(PRIME.id, ds);
  await seedAchievements(PRIME.id, badges);
  await seedPeopleNotifications(PRIME.id, files, badges.at(-1) ?? null);
  await prisma.tenant.update({ where: { id: PRIME.id }, data: { storageUsedBytes: files.totalBytes } });
  const statRows = await seedDailyStats(prisma, { tenantId: PRIME.id, since: createdAt, now: new Date(NOW) });

  const won = leads.filter((l) => l.outcome === 'WON').length;
  const lost = leads.filter((l) => l.outcome === 'LOST').length;
  console.log(`  ${leads.length} leads (${won} won, ${lost} lost, ${leads.length - won - lost} open) over ${DEMO_HISTORY_DAYS} days`);
  console.log(`  this month: ${month.reserved} deals reserved, ${month.contracted} contracted`);
  console.log(`  demo agent: ${touchesToday} touches today, ${streak}-day streak, badge ${badges.at(-1)?.label ?? 'none'} (${badges.at(-1)?.unlockedAt.toISOString() ?? '-'})`);
  console.log(`  ${files.imports.length} imports, ${files.exports.length} exports, ${apiKeys.length} API keys, ${projectUpdates.length} project updates, ${auditCount} audit events, ${statRows} daily stat rows`);
  return { createdAt, leads: leads.length };
}

interface SeededAgency {
  spec: AgencySpec;
  createdAt: Date;
  contractId: string;
  users: WorkspaceUser[];
}

/** One of the other agencies: team, contract, catalog and a history sized to it. */
async function seedAgency(
  spec: AgencySpec,
  permissionIds: Map<string, string>,
  passwordHash: string,
): Promise<SeededAgency> {
  const createdAt = new Date(clockFor().before(NOW - spec.createdDaysAgo * DAY, NOW - spec.createdDaysAgo * DAY + 10 * HOUR));
  const roleIds = {
    owner: agencyRecordId('33333333', spec.index, 1, 1),
    manager: agencyRecordId('33333333', spec.index, 1, 2),
    agent: agencyRecordId('33333333', spec.index, 1, 3),
  };
  const users: WorkspaceUser[] = spec.users.map((user, n) => ({
    id: agencyRecordId('55555555', spec.index, 2, n + 1),
    name: user.name,
    email: emailFor(user.name, spec.domain),
    roleId: roleIds[user.role],
    createdAt: new Date(createdAt.getTime() + (user.joinedAfterDays ?? 0) * DAY + (n + 1) * 10 * MINUTE),
  }));
  await seedWorkspaceFoundation(
    {
      id: spec.id,
      slug: spec.slug,
      name: spec.name,
      status: spec.status,
      planId: PLAN_IDS[spec.contract.plan as PlanKey],
      createdAt,
      roleIds,
      users,
    },
    permissionIds,
    passwordHash,
  );

  const contractId = agencyRecordId('aaaaaaaa', spec.index, 3, 1);
  const contractStart = new Date(clockFor().dayStart(createdAt.getTime()));
  const endsAt = spec.contract.trialDays
    ? new Date(contractStart.getTime() + spec.contract.trialDays * DAY)
    : new Date(Date.UTC(contractStart.getUTCFullYear(), contractStart.getUTCMonth() + (spec.contract.months ?? 12), contractStart.getUTCDate(), contractStart.getUTCHours()));
  await seedContract({
    id: contractId,
    tenantId: spec.id,
    name: spec.contract.name,
    planId: PLAN_IDS[spec.contract.plan],
    price: spec.contract.price,
    method: PaymentMethod[spec.contract.method],
    frequency: PaymentFrequency[spec.contract.frequency],
    startsAt: contractStart,
    endsAt,
    status: ContractStatus.ACTIVE,
    autoRenew: !spec.contract.trialDays,
    discountPercent: spec.contract.discountPercent,
    notes: spec.contract.notes,
    createdAt: new Date(createdAt.getTime() - (spec.contract.trialDays ? 2 * HOUR : 3 * DAY)),
    createdByAdminId: spec.contract.trialDays ? PLATFORM_ADMIN_IDS.support : PLATFORM_ADMIN_IDS.billing,
  });

  const catalog = await seedWorkspaceCatalog({ tenantId: spec.id, createdAt, projectKeys: spec.projects });
  const until = spec.suspendedDaysAgo ? NOW - spec.suspendedDaysAgo * DAY : NOW;
  const historyDays = Math.max(1, Math.floor((until - createdAt.getTime()) / DAY) - 1);
  const owner = users.find((u) => u.roleId === roleIds.owner)!;
  const managers = users.filter((u) => u.roleId === roleIds.manager);
  const sellers = users.filter((u) => u.roleId !== roleIds.owner || users.length <= 3);
  const ds = generateDemoDataset({
    tenantId: spec.id,
    ownerId: owner.id,
    managerIds: managers.map((m) => m.id),
    agents: sellers.map((u) => ({
      userId: u.id,
      capacity: u.roleId === roleIds.agent ? faker.number.float({ min: 0.8, max: 1.3 }) : 0.35,
      skill: faker.number.float({ min: 0.75, max: 1.35 }),
      responseMinutes: Math.round(lognormal(12, 0.6)),
      joinedDaysAgo: Math.max(1, Math.floor((until - u.createdAt.getTime()) / DAY)),
    })),
    sources: AGENCY_SOURCE_PROFILES.map((profile) => ({ ...profile, id: catalog.sourceIds.get(profile.name)! })),
    projects: catalog.projects,
    lostReasons: catalog.lostReasons,
    userNames: new Map(users.map((u) => [u.id, u.name])),
    schedule: DEFAULT_WORK_SCHEDULE,
    now: until,
    pipelines: [{ ...catalog.pipelines[0], targetLeads: spec.targetLeads, historyDays }],
  });
  await writeDemoDataset(prisma, ds);
  await prisma.tenant.update({
    where: { id: spec.id },
    data: { storageUsedBytes: BigInt(spec.targetLeads) * BigInt(faker.number.int({ min: 90_000, max: 260_000 })) },
  });
  for (const user of users) {
    // Nobody signs in to a suspended workspace.
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date(until - faker.number.int({ min: 30, max: 60 * 40 }) * MINUTE) },
    });
  }
  if (spec.status !== TenantStatus.SUSPENDED) {
    await seedDailyStats(prisma, { tenantId: spec.id, since: createdAt, now: new Date(NOW) });
  }
  console.log(`  ${spec.name} (${spec.status.toLowerCase()}): ${users.length} people, ${ds.leads.length} leads`);
  return { spec, createdAt, contractId, users };
}

/** A prospect's draft contract, waiting for the workspace to be created. */
async function seedProspectDraft(): Promise<void> {
  await seedContract({
    id: CONTRACT_IDS.prospectDraft,
    tenantId: null,
    name: 'Horizon Brokers – Enterprise (draft)',
    planId: PLAN_IDS.enterprise,
    price: 21_000,
    method: PaymentMethod.CHEQUE,
    frequency: PaymentFrequency.QUARTERLY,
    startsAt: new Date(clockFor().dayStart(NOW, 10)),
    endsAt: null,
    status: ContractStatus.DRAFT,
    autoRenew: true,
    discountPercent: 15,
    notes: 'Waiting for the signed copy. 25 seats, two branches.',
    createdAt: daysAgo(3),
    createdByAdminId: PLATFORM_ADMIN_IDS.billing,
  });
}

// ---------------------------------------------------------------------------
// Admin side: support inbox, notes, audit trail
// ---------------------------------------------------------------------------

async function seedSupport(agencies: SeededAgency[]): Promise<void> {
  const delta = agencies.find((a) => a.spec.slug === 'delta-homes');
  const sahel = agencies.find((a) => a.spec.slug === 'sahel-coast');
  type Message = { from: 'user' | 'admin'; body: string; minutesAgo: number };
  const conversations: Array<{
    tenantId: string;
    userId: string;
    subject: string;
    status: SupportConversationStatus;
    messages: Message[];
    closedMinutesAgo?: number;
  }> = [
    {
      tenantId: PRIME.id,
      userId: OWNER_ID,
      subject: 'Adding two agents next month',
      status: SupportConversationStatus.WAITING_ON_ADMIN,
      messages: [
        { from: 'user', body: 'Hi, we are hiring two agents for the New Capital team next month. Do we need to change anything in our contract, or can I just add them?', minutesAgo: 27 * 60 },
        { from: 'admin', body: 'Hi Hesham, your Enterprise plan has no seat limit, so you can add them from Settings › Users whenever they join. They will get an email to set their password.', minutesAgo: 25 * 60 },
        { from: 'user', body: 'Great, thanks. One more thing: can the team leader see only his team’s leads?', minutesAgo: 95 },
      ],
    },
  ];
  if (delta) {
    const manager = delta.users[1];
    conversations.push({
      tenantId: delta.spec.id,
      userId: manager.id,
      subject: 'Import stopped with "No phone column found"',
      status: SupportConversationStatus.RESOLVED,
      closedMinutesAgo: 2 * 24 * 60,
      messages: [
        { from: 'user', body: 'Our CSV from the ad agency fails right away with "No phone column found". The file definitely has phone numbers.', minutesAgo: 3 * 24 * 60 },
        { from: 'admin', body: 'Thanks Rania. The phone column in that file is called "Mobile No." — in step 2 of the import, map it to Phone and run it again. We will also add that header to the automatic matching.', minutesAgo: 3 * 24 * 60 - 40 },
        { from: 'user', body: 'That worked, 212 leads imported. Thank you!', minutesAgo: 2 * 24 * 60 + 30 },
      ],
    });
  }
  if (sahel) {
    conversations.push({
      tenantId: sahel.spec.id,
      userId: sahel.users[0].id,
      subject: 'Can agents see each other’s leads?',
      status: SupportConversationStatus.WAITING_ON_USER,
      messages: [
        { from: 'user', body: 'Before the summer season: can my agents see each other’s leads, or only their own?', minutesAgo: 6 * 60 },
        { from: 'admin', body: 'Only their own plus unassigned ones, by default. If you want a senior agent to see a group’s leads, create a team in Settings › Teams and make them its leader. Would you like us to walk you through it on a call?', minutesAgo: 5 * 60 },
      ],
    });
  }

  for (const conversation of conversations) {
    const sorted = [...conversation.messages].sort((a, b) => b.minutesAgo - a.minutesAgo);
    const last = sorted[sorted.length - 1];
    const lastAt = new Date(NOW - last.minutesAgo * MINUTE);
    const adminUnread = conversation.status === SupportConversationStatus.WAITING_ON_ADMIN ? 1 : 0;
    const userUnread = conversation.status === SupportConversationStatus.WAITING_ON_USER ? 1 : 0;
    await prisma.supportConversation.create({
      data: {
        tenantId: conversation.tenantId,
        createdByUserId: conversation.userId,
        assignedAdminId: PLATFORM_ADMIN_IDS.support,
        subject: conversation.subject,
        status: conversation.status,
        lastMessageAt: lastAt,
        lastMessagePreview: last.body.slice(0, 280),
        userUnreadCount: userUnread,
        adminUnreadCount: adminUnread,
        createdAt: new Date(NOW - sorted[0].minutesAgo * MINUTE),
        updatedAt: lastAt,
        closedAt: conversation.closedMinutesAgo ? new Date(NOW - conversation.closedMinutesAgo * MINUTE) : null,
        messages: {
          create: sorted.map((message) => ({
            tenantId: conversation.tenantId,
            authorType: message.from === 'user' ? SupportMessageAuthorType.USER : SupportMessageAuthorType.ADMIN,
            authorUserId: message.from === 'user' ? conversation.userId : null,
            authorAdminId: message.from === 'admin' ? PLATFORM_ADMIN_IDS.support : null,
            body: message.body,
            createdAt: new Date(NOW - message.minutesAgo * MINUTE),
          })),
        },
      },
    });
  }
}

async function seedTenantNotes(agencies: SeededAgency[]): Promise<void> {
  const tenantIds = [PRIME.id, ...agencies.map((a) => a.spec.id)];
  await prisma.tenantNote.deleteMany({ where: { tenantId: { in: tenantIds } } });
  const orchid = agencies.find((a) => a.spec.status === TenantStatus.SUSPENDED);
  const notes: Array<{ tenantId: string; authorAdminId: string; content: string; at: Date }> = [
    { tenantId: PRIME.id, authorAdminId: PLATFORM_ADMIN_IDS.billing, content: 'Moved from Growth to Enterprise at signing for API access (website form and Zapier). Pays on the 1st by bank transfer.', at: daysAgo(PRIME.createdDaysAgo - 1) },
  ];
  if (orchid) {
    notes.push({
      tenantId: orchid.spec.id,
      authorAdminId: PLATFORM_ADMIN_IDS.billing,
      content: 'Suspended after two unpaid invoices. The owner promised a transfer by the 10th; reactivate once it arrives.',
      at: daysAgo(orchid.spec.suspendedDaysAgo ?? 0),
    });
  }
  for (const note of notes) {
    await prisma.tenantNote.create({
      data: { tenantId: note.tenantId, authorAdminId: note.authorAdminId, content: note.content, createdAt: note.at, updatedAt: note.at },
    });
  }
}

/**
 * The admin trail in the order things happened: plans, then each contract,
 * then its workspace; suspensions; recent sign-ins. Rows from earlier seeds
 * (metadata.seed) are replaced; real admin activity is kept.
 */
async function seedAdminAuditTrail(primeCreatedAt: Date, agencies: SeededAgency[]): Promise<void> {
  await prisma.adminAuditLog.deleteMany({ where: { metadata: { path: ['seed'], equals: true } } });
  await prisma.adminSecurityEvent.deleteMany({ where: { metadata: { path: ['seed'], equals: true } } });
  const clock = clockFor();
  const logs: Prisma.AdminAuditLogCreateManyInput[] = [];
  const office = { ipAddress: '197.45.12.80', userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15', fingerprint: 'nomow-office-mac' };
  const add = (actorAdminId: string, action: string, entityType: string, entityId: string | null, metadata: Record<string, unknown>, at: number) =>
    logs.push({
      actorAdminId,
      actorType: AdminActorType.ADMIN,
      action,
      entityType,
      entityId,
      ...office,
      metadata: { seed: true, ...metadata } as Prisma.InputJsonValue,
      createdAt: new Date(clock.before(at, NOW - MINUTE)),
    });

  const platformStart = NOW - PLATFORM_AGE_DAYS * DAY;
  for (const plan of SUBSCRIPTION_PLANS) {
    add(PLATFORM_ADMIN_IDS.initial, 'PLAN_CREATED', 'SubscriptionPlan', plan.id, { name: plan.name }, platformStart + HOUR);
  }
  for (const admin of PLATFORM_TEAM) {
    add(PLATFORM_ADMIN_IDS.initial, 'ADMIN_CREATED', 'PlatformAdmin', admin.id, { email: admin.email, fullName: admin.fullName }, NOW - admin.joinedDaysAgo * DAY);
  }

  const workspaces: Array<{
    id: string;
    name: string;
    createdAt: Date;
    contractId: string;
    ownerEmail: string;
    trial: boolean;
    spec: AgencySpec | null;
  }> = [
    { id: PRIME.id, name: PRIME.name, createdAt: primeCreatedAt, contractId: CONTRACT_IDS.primeEstates, ownerEmail: 'owner@primeestates.com', trial: false, spec: null as AgencySpec | null },
    ...agencies.map((a) => ({
      id: a.spec.id,
      name: a.spec.name,
      createdAt: a.createdAt,
      contractId: a.contractId,
      ownerEmail: a.users[0].email,
      trial: Boolean(a.spec.contract.trialDays),
      spec: a.spec,
    })),
  ];
  for (const ws of workspaces) {
    const actor = ws.trial ? PLATFORM_ADMIN_IDS.support : PLATFORM_ADMIN_IDS.billing;
    const created = ws.createdAt.getTime();
    add(actor, 'CONTRACT_CREATED', 'TenantContract', ws.contractId, { contractName: ws.name }, created - (ws.trial ? 2 * HOUR : 3 * DAY));
    add(PLATFORM_ADMIN_IDS.initial, 'TENANT_CREATED', 'Tenant', ws.id, { name: ws.name, contractId: ws.contractId, ownerEmail: ws.ownerEmail }, created);
    if (ws.spec?.suspendedDaysAgo) {
      add(PLATFORM_ADMIN_IDS.billing, 'TENANT_SUSPENDED', 'Tenant', ws.id, { name: ws.name, reason: 'Two unpaid invoices' }, NOW - ws.spec.suspendedDaysAgo * DAY);
    }
    if (ws.spec?.contract.discountPercent) {
      add(PLATFORM_ADMIN_IDS.billing, 'CONTRACT_UPDATED', 'TenantContract', ws.contractId, { changedFields: ['discountPercent'] }, created + 30 * DAY);
    }
  }
  add(PLATFORM_ADMIN_IDS.billing, 'CONTRACT_CREATED', 'TenantContract', CONTRACT_IDS.prospectDraft, { contractName: 'Horizon Brokers – Enterprise (draft)' }, NOW - 3 * DAY);
  add(PLATFORM_ADMIN_IDS.support, 'SUPPORT_REPLY_SENT', 'SupportConversation', null, { tenant: PRIME.name }, NOW - 25 * HOUR);
  add(PLATFORM_ADMIN_IDS.support, 'SUPPORT_STATUS_CHANGED', 'SupportConversation', null, { status: 'RESOLVED' }, NOW - 2 * DAY);
  for (const [adminId, hoursAgo] of [
    [PLATFORM_ADMIN_IDS.initial, 0.4],
    [PLATFORM_ADMIN_IDS.support, 6],
    [PLATFORM_ADMIN_IDS.billing, 20],
    [PLATFORM_ADMIN_IDS.initial, 26],
  ] as const) {
    add(adminId, 'LOGIN', 'PlatformAdmin', adminId, {}, NOW - hoursAgo * HOUR);
  }
  await prisma.adminAuditLog.createMany({ data: logs });

  const events: Prisma.AdminSecurityEventCreateManyInput[] = [
    ...[PLATFORM_ADMIN_IDS.initial, PLATFORM_ADMIN_IDS.support, PLATFORM_ADMIN_IDS.billing].map((adminId, i) => ({
      adminId,
      eventType: AdminSecurityEventType.LOGIN_SUCCESS,
      severity: SecuritySeverity.LOW,
      ...office,
      metadata: { seed: true },
      createdAt: new Date(NOW - [0.4, 6, 20][i] * HOUR),
    })),
    {
      adminId: PLATFORM_ADMIN_IDS.initial,
      eventType: AdminSecurityEventType.TOKEN_REFRESH,
      severity: SecuritySeverity.LOW,
      ...office,
      metadata: { seed: true },
      createdAt: new Date(NOW - 10 * MINUTE),
    },
    {
      adminId: null,
      eventType: AdminSecurityEventType.LOGIN_FAILED,
      severity: SecuritySeverity.MEDIUM,
      ipAddress: '203.0.113.50',
      userAgent: 'python-requests/2.32',
      fingerprint: 'unknown-device',
      metadata: { seed: true, reason: 'not_found' },
      createdAt: new Date(NOW - 31 * HOUR),
    },
  ];
  await prisma.adminSecurityEvent.createMany({ data: events });
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

/**
 * Sign-in for the seeded users. The defaults are in the repo, so a database
 * anyone else can reach (staging) sets its own through the environment
 * (infra/secrets.example.env).
 */
function seedCredentials() {
  const fromEnv = (name: string) => process.env[name]?.trim() || undefined;
  const credentials = {
    userPassword: fromEnv('SEED_USER_PASSWORD') ?? 'Password123!',
    adminEmail: fromEnv('SEED_ADMIN_EMAIL') ?? 'admin@nomow.app',
    adminPassword: fromEnv('SEED_ADMIN_PASSWORD') ?? 'Admin123!',
  };
  if (process.env.NODE_ENV === 'production') {
    const missing = ['SEED_USER_PASSWORD', 'SEED_ADMIN_EMAIL', 'SEED_ADMIN_PASSWORD'].filter((name) => !fromEnv(name));
    if (missing.length) {
      throw new Error(`NODE_ENV=production: set ${missing.join(', ')} (the defaults are public)`);
    }
  }
  return credentials;
}

async function main(): Promise<void> {
  initFaker();
  console.log('Seeding the Nomow database...\n');

  const credentials = seedCredentials();
  const passwordHash = await argon2.hash(credentials.userPassword);
  const adminPasswordHash = await argon2.hash(credentials.adminPassword);

  await seedSubscriptionPlans();
  const permissionIds = await seedPermissions();
  const adminPermissionIds = await seedAdminPermissions();
  await seedAdminRoles();
  await seedAdminRolePermissions(adminPermissionIds);
  await seedPlatformAdmins(credentials.adminEmail, adminPasswordHash);
  console.log('✓ Plans, permissions, platform admins');

  // Every workspace's old data goes first: ids come from the seeded faker,
  // so one workspace's new rows can reuse ids another still holds.
  const seeded = await prisma.tenant.findMany({
    where: { slug: { in: [PRIME.slug, ...OTHER_AGENCIES.map((a) => a.slug)] } },
    select: { id: true },
  });
  for (const tenant of seeded) await clearTenantSampleData(tenant.id);

  console.log('\nPrime Estates (demo workspace):');
  const prime = await seedPrimeEstates(permissionIds, passwordHash);

  console.log('\nOther agencies:');
  const agencies: SeededAgency[] = [];
  for (const spec of OTHER_AGENCIES) {
    agencies.push(await seedAgency(spec, permissionIds, passwordHash));
  }
  await seedProspectDraft();

  await seedSupport(agencies);
  await seedTenantNotes(agencies);
  await seedAdminAuditTrail(prime.createdAt, agencies);
  console.log('✓ Support inbox, tenant notes, admin audit trail');

  const shownPassword = process.env.SEED_USER_PASSWORD ? '<SEED_USER_PASSWORD>' : credentials.userPassword;
  const shownAdminPassword = process.env.SEED_ADMIN_PASSWORD ? '<SEED_ADMIN_PASSWORD>' : credentials.adminPassword;
  console.log('\nSeed complete.');
  console.log('\nLogin (prime-estates):');
  console.log('  tenantSlug: prime-estates');
  console.log(`  owner@primeestates.com / ${shownPassword}`);
  console.log(`  manager@primeestates.com / ${shownPassword}`);
  console.log(`  agent@primeestates.com / ${shownPassword}`);
  console.log('  (+ 8 more team members, e.g. mona.adel@primeestates.com, same password)');
  console.log('\nLogin (admin):');
  console.log(`  ${credentials.adminEmail} / ${shownAdminPassword}`);
  console.log(`  (+ ${PLATFORM_TEAM.map((a) => a.email).join(', ')}, same password)`);
  console.log('\nStable sample IDs (prime-estates):');
  console.log(`  developerId (${DEMO_DEVELOPERS[0].name}): ${PRIME_DEVELOPER_IDS.nileCrest}`);
  console.log(`  projectId (${DEMO_PROJECTS[0].name}): ${PRIME_PROJECT_IDS.nileCrestNewCairo}`);
  console.log('\nRe-run is idempotent for foundation data; CRM sample data is refreshed each run.');
  console.log('Set SEED_RANDOM_SEED for reproducible faker output.');
}

main()
  .catch((error: unknown) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
