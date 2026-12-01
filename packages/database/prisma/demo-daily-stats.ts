/**
 * The daily stats job's output (`UserDailyStat`) for a seeded workspace, so
 * Tasks done, SLA and first-reply figures show from the first sign-in instead
 * of waiting for the job's backfill.
 *
 * The counters follow the job's rules exactly (apps/api/src/modules/stats:
 * daily-stats.service.ts `collect` and utils/daily-counters.ts). The seed
 * cannot import the API, so they are repeated here; the job recomputes
 * today and the last days from the same records, and gets the same rows.
 * Change both together.
 */
import { DealStatus, InteractionChannel, Prisma, TaskStatus, type PrismaClient } from '@prisma/client';
import {
  addWorkingMinutes,
  getZonedParts,
  workingMinutesBetween,
  zonedTimeToUtc,
  type WorkSchedule,
} from '@crmpro/shared/workflow';

/** CALL_CHANNELS and ANSWERED_OUTCOMES in apps/api/src/modules/stats/stats.constants.ts. */
const CALL_CHANNELS = new Set<string>(['CALL', 'VIDEO_CALL']);
const ANSWERED_OUTCOMES = new Set<string>([
  'ANSWERED_INTERESTED',
  'ANSWERED_NOT_NOW',
  'CALLBACK_REQUESTED',
  'NOT_INTERESTED',
  'MEETING_BOOKED',
  'VISIT_BOOKED',
  'VISIT_DONE',
  'OFFER_SENT',
  'NEGOTIATING',
  'RESERVED',
]);

interface Counters {
  interactions: number;
  calls: number;
  whatsapps: number;
  meetings: number;
  visits: number;
  answered: number;
  tasksDue: number;
  tasksDone: number;
  tasksOverdue: number;
  tasksSnoozed: number;
  slaHits: number;
  slaMisses: number;
  firstResponseCount: number;
  firstResponseMinutesTotal: number;
  dealsReserved: number;
  dealsContracted: number;
  dealsCancelled: number;
  revenue: Prisma.Decimal;
  commission: Prisma.Decimal;
}

function emptyCounters(): Counters {
  return {
    interactions: 0,
    calls: 0,
    whatsapps: 0,
    meetings: 0,
    visits: 0,
    answered: 0,
    tasksDue: 0,
    tasksDone: 0,
    tasksOverdue: 0,
    tasksSnoozed: 0,
    slaHits: 0,
    slaMisses: 0,
    firstResponseCount: 0,
    firstResponseMinutesTotal: 0,
    dealsReserved: 0,
    dealsContracted: 0,
    dealsCancelled: 0,
    revenue: new Prisma.Decimal(0),
    commission: new Prisma.Decimal(0),
  };
}

function isAllZero(c: Counters): boolean {
  return (
    Object.entries(c).every(([key, value]) =>
      key === 'revenue' || key === 'commission' ? true : value === 0,
    ) &&
    c.revenue.isZero() &&
    c.commission.isZero()
  );
}

interface LocalDay {
  /** "YYYY-MM-DD". */
  key: string;
  start: number;
  end: number;
}

function localDay(t: number, timeZone: string, offset = 0): LocalDay {
  const p = getZonedParts(new Date(t), timeZone);
  const d = new Date(Date.UTC(p.year, p.month - 1, p.day + offset));
  const next = new Date(Date.UTC(p.year, p.month - 1, p.day + offset + 1));
  return {
    key: d.toISOString().slice(0, 10),
    start: zonedTimeToUtc(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), 0, 0, timeZone).getTime(),
    end: zonedTimeToUtc(next.getUTCFullYear(), next.getUTCMonth() + 1, next.getUTCDate(), 0, 0, timeZone).getTime(),
  };
}

/**
 * Writes one row per user per local day from `since` to today (rows with all
 * counters at zero are skipped, as the job does). Returns the rows written.
 */
export async function seedDailyStats(
  prisma: PrismaClient,
  params: { tenantId: string; since: Date; now?: Date },
): Promise<number> {
  const { tenantId } = params;
  const now = (params.now ?? new Date()).getTime();
  const settings = await prisma.tenantSettings.findUniqueOrThrow({ where: { tenantId } });
  const schedule: WorkSchedule = {
    timeZone: settings.timezone,
    workingDays: settings.workingDays,
    startMinute: settings.workdayStartMinute,
    endMinute: settings.workdayEndMinute,
  };
  const timeZone = schedule.timeZone;

  const [interactions, tasks, deals, leads] = await Promise.all([
    prisma.interaction.findMany({
      where: { tenantId, lead: { deletedAt: null } },
      select: { userId: true, channel: true, outcome: true, occurredAt: true },
    }),
    prisma.task.findMany({
      where: { tenantId },
      select: { assigneeId: true, dueAt: true, status: true, completedAt: true, createdAt: true },
    }),
    prisma.deal.findMany({
      where: { tenantId, agentId: { not: null }, lead: { deletedAt: null } },
      select: {
        agentId: true,
        status: true,
        reservedAt: true,
        contractedAt: true,
        cancelledAt: true,
        price: true,
        commissionAmount: true,
      },
    }),
    prisma.lead.findMany({
      where: { tenantId, deletedAt: null, assignedUserId: { not: null }, assignedAt: { not: null } },
      select: {
        assignedUserId: true,
        assignedAt: true,
        firstContactedAt: true,
        slaBreachedAt: true,
        closedAt: true,
        interactions: { orderBy: { occurredAt: 'asc' }, take: 1, select: { userId: true } },
      },
    }),
  ]);

  const book = new Map<string, Map<string, Counters>>();
  const counters = (dayKey: string, userId: string): Counters => {
    let users = book.get(dayKey);
    if (!users) {
      users = new Map();
      book.set(dayKey, users);
    }
    let c = users.get(userId);
    if (!c) {
      c = emptyCounters();
      users.set(userId, c);
    }
    return c;
  };
  const keyOf = (t: Date) => localDay(t.getTime(), timeZone).key;

  for (const i of interactions) {
    const c = counters(keyOf(i.occurredAt), i.userId);
    c.interactions += 1;
    if (CALL_CHANNELS.has(i.channel)) c.calls += 1;
    if (i.channel === InteractionChannel.WHATSAPP) c.whatsapps += 1;
    if (i.channel === InteractionChannel.MEETING) c.meetings += 1;
    if (i.channel === InteractionChannel.SITE_VISIT || i.outcome === 'VISIT_DONE') c.visits += 1;
    if (ANSWERED_OUTCOMES.has(i.outcome)) c.answered += 1;
  }

  // Days after today are dropped when the rows are written.
  for (const t of tasks) {
    if (t.status !== TaskStatus.CANCELLED) {
      counters(keyOf(t.dueAt), t.assigneeId).tasksDue += 1;
    }
    if (t.status === TaskStatus.DONE && t.completedAt) {
      counters(keyOf(t.completedAt), t.assigneeId).tasksDone += 1;
    }
  }

  for (const d of deals) {
    const agentId = d.agentId!;
    if (d.status !== DealStatus.CANCELLED) {
      counters(keyOf(d.reservedAt), agentId).dealsReserved += 1;
      if (d.contractedAt) {
        const c = counters(keyOf(d.contractedAt), agentId);
        c.dealsContracted += 1;
        c.revenue = c.revenue.add(d.price);
        c.commission = c.commission.add(d.commissionAmount ?? 0);
      }
    }
    if (d.cancelledAt) counters(keyOf(d.cancelledAt), agentId).dealsCancelled += 1;
  }

  for (const lead of leads) {
    const userId = lead.assignedUserId!;
    const assignedAt = lead.assignedAt!;
    const first = lead.firstContactedAt;
    // classifySla: the deadline of this assignment, on the day it falls.
    if (!(first && first < assignedAt)) {
      const breached = lead.slaBreachedAt && lead.slaBreachedAt >= assignedAt ? lead.slaBreachedAt : null;
      const deadline = breached ?? addWorkingMinutes(assignedAt, settings.firstContactSlaMinutes, schedule);
      let result: 'hit' | 'miss' | null = null;
      if (breached) result = 'miss';
      else if (first) result = first <= deadline ? 'hit' : 'miss';
      else if (deadline.getTime() > now) result = null;
      else if (lead.closedAt && lead.closedAt <= deadline) result = null;
      else result = 'miss';
      if (result) {
        const c = counters(keyOf(deadline), userId);
        if (result === 'hit') c.slaHits += 1;
        else c.slaMisses += 1;
      }
    }
    // firstResponseMinutes: the assignee's own first touch, in working minutes.
    if (first && first >= assignedAt && lead.interactions[0]?.userId === userId) {
      const c = counters(keyOf(first), userId);
      c.firstResponseCount += 1;
      c.firstResponseMinutesTotal += workingMinutesBetween(assignedAt, first, schedule);
    }
  }

  // Overdue at the end of each day (or now, for today): due before the
  // cutoff, created before it, and not closed before it.
  const firstDay = localDay(params.since.getTime(), timeZone);
  const today = localDay(now, timeZone);
  for (let offset = 0; ; offset++) {
    const day = localDay(firstDay.start + 12 * 3_600_000, timeZone, offset);
    if (day.key > today.key) break;
    const cutoff = Math.min(day.end, now);
    for (const t of tasks) {
      if (t.dueAt.getTime() >= cutoff || t.createdAt.getTime() >= cutoff) continue;
      const open = t.status === TaskStatus.OPEN;
      const closedLater = t.completedAt !== null && t.completedAt.getTime() >= cutoff;
      if (open || closedLater) counters(day.key, t.assigneeId).tasksOverdue += 1;
    }
  }

  const users = new Set(
    (await prisma.user.findMany({ where: { tenantId }, select: { id: true } })).map((u) => u.id),
  );
  const computedAt = new Date(now);
  const rows: Prisma.UserDailyStatCreateManyInput[] = [];
  for (const [dayKey, byUser] of book) {
    if (dayKey < firstDay.key || dayKey > today.key) continue;
    for (const [userId, c] of byUser) {
      if (!users.has(userId) || isAllZero(c)) continue;
      rows.push({ tenantId, userId, day: new Date(`${dayKey}T00:00:00.000Z`), ...c, computedAt });
    }
  }
  await prisma.userDailyStat.deleteMany({ where: { tenantId } });
  for (let i = 0; i < rows.length; i += 2000) {
    await prisma.userDailyStat.createMany({ data: rows.slice(i, i + 2000) });
  }
  return rows.length;
}
