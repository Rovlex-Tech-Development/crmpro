/**
 * Shapes a generated demo dataset (demo-dataset.ts) before it is saved, so
 * the first screens of the demo are never empty, whatever day the seed runs:
 *
 * - the current month has deals reserved and contracted, even on the 1st;
 * - the demo agent has worked today (calls, WhatsApps, a meeting), with more
 *   left to do, so the Today ring and counters show progress;
 * - the demo agent is on a 4-day streak (the fifth working day back missed
 *   its plan);
 * - the demo agent has just unlocked a badge when one is within reach.
 *
 * Every change keeps the records consistent: an interaction closes the task
 * planned for it, a won lead gets its stage change, deal and note, and the
 * lead row's contact facts follow.
 */
import { faker } from '@faker-js/faker';
import {
  InteractionOutcome,
  InterestLevel,
  LeadActivityEventType,
  Prisma,
  TaskOrigin,
  TaskPriority,
  TaskStatus,
  TaskType,
  type InteractionChannel,
} from '@prisma/client';
import { ACHIEVEMENT_KEYS, getAchievement } from '@crmpro/shared/achievements';
import { NEXT_STEP_DEFAULTS, resolveNextStepDueAt } from '@crmpro/shared/workflow';
import {
  DAY,
  HOUR,
  MINUTE,
  SKIP_REASONS,
  UNANSWERED,
  WON_NOTES,
  fillTemplate,
  formatEgp,
  roundTo,
  type DemoDataset,
  type DemoDealRow,
  type DemoLeadContext,
  type DemoTaskRow,
} from './demo-dataset';

/** Today's streak counts a day once this share of its due tasks is done. */
const STREAK_THRESHOLD = 0.8;


function ms(value: Date | string | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  return new Date(value).getTime();
}

function stageIndex(ctx: DemoLeadContext): number {
  return ctx.openStages.findIndex((stage) => stage.id === ctx.row.pipelineStageId);
}

function isOpenLead(ctx: DemoLeadContext): boolean {
  return ctx.summary.outcome === 'OPEN' && ctx.row.status === 'OPEN' && stageIndex(ctx) >= 0;
}

function openTasksOf(ds: DemoDataset, leadId: string): DemoTaskRow[] {
  return ds.tasks.filter((task) => task.leadId === leadId && task.status === TaskStatus.OPEN);
}

/** The lead's "next step" column follows its earliest open task. */
function syncNextTask(ds: DemoDataset, ctx: DemoLeadContext): void {
  const dues = openTasksOf(ds, ctx.row.id).map((task) => ms(task.dueAt)!);
  ctx.row.nextTaskDueAt = dues.length ? new Date(Math.min(...dues)) : null;
}

/** `count` working times in [from, to), sorted; the last hours before `to` when there is no working time. */
export function spreadTimes(ds: DemoDataset, from: number, to: number, count: number): number[] {
  const { clock } = ds;
  const minutes = to > from ? clock.between(from, to) : 0;
  const times =
    minutes >= 30
      ? Array.from({ length: count }, () =>
          clock.add(from, Math.max(5, faker.number.float({ min: 0.03, max: 0.97 }) * minutes)),
        )
      : Array.from({ length: count }, () => to - faker.number.int({ min: 5, max: 120 }) * MINUTE);
  return times.sort((a, b) => a - b);
}

interface NextStep {
  dueAt: number;
  type: TaskType;
  title: string;
}

/** The default next step for an outcome, inside working hours. */
function defaultNextStep(ds: DemoDataset, outcome: InteractionOutcome, at: number): NextStep | null {
  const suggestion = NEXT_STEP_DEFAULTS[outcome];
  if (!suggestion) return null;
  const due = resolveNextStepDueAt(suggestion.offset, new Date(at), ds.clock.schedule.timeZone);
  return {
    dueAt: ds.clock.inWork(due.getTime()),
    type: suggestion.type as TaskType,
    title: suggestion.title,
  };
}

/**
 * Logs one interaction by the lead's owner at `at`: it closes the lead's open
 * next step and, when given, plans the next one.
 */
export function logTouch(
  ds: DemoDataset,
  ctx: DemoLeadContext,
  channel: InteractionChannel,
  outcome: InteractionOutcome,
  at: number,
  nextStep: NextStep | null,
): string {
  const lead = ctx.row;
  const actor = lead.assignedUserId!;
  const interactionId = faker.string.uuid();
  ds.interactions.push({
    id: interactionId,
    tenantId: ds.tenantId,
    leadId: lead.id,
    userId: actor,
    channel,
    outcome,
    durationSeconds:
      channel === 'CALL' && !UNANSWERED.includes(outcome)
        ? faker.number.int({ min: 90, max: 15 * 60 })
        : channel === 'MEETING' || channel === 'SITE_VISIT'
          ? faker.number.int({ min: 30, max: 90 }) * 60
          : null,
    occurredAt: new Date(at),
    createdAt: new Date(at),
  });
  ds.activities.push({
    tenantId: ds.tenantId,
    leadId: lead.id,
    actorUserId: actor,
    eventType: LeadActivityEventType.INTERACTION_LOGGED,
    metadata: { interactionId, channel, direction: 'OUTBOUND', outcome },
    createdAt: new Date(at),
  });

  // The touch is what the planned step asked for.
  for (const task of openTasksOf(ds, lead.id)) {
    task.status = TaskStatus.DONE;
    task.completedAt = new Date(at);
    task.completedInteractionId = interactionId;
    if (ms(task.dueAt)! > at) {
      task.dueAt = new Date(at - faker.number.int({ min: 5, max: 40 }) * MINUTE);
    }
    if (ms(task.createdAt)! > ms(task.dueAt)!) task.createdAt = new Date(ms(task.dueAt)! - HOUR);
  }
  if (nextStep) {
    ds.tasks.push({
      id: faker.string.uuid(),
      tenantId: ds.tenantId,
      leadId: lead.id,
      assigneeId: actor,
      createdByUserId: actor,
      type: nextStep.type,
      title: nextStep.title,
      dueAt: new Date(nextStep.dueAt),
      priority: TaskPriority.NORMAL,
      origin: TaskOrigin.SELF,
      status: TaskStatus.OPEN,
      createdAt: new Date(at),
    });
  }

  const unanswered = UNANSWERED.includes(outcome);
  lead.firstContactedAt ??= new Date(at);
  lead.lastContactedAt = new Date(Math.max(at, ms(lead.lastContactedAt) ?? 0));
  lead.contactAttempts = (lead.contactAttempts ?? 0) + 1;
  lead.unansweredStreak = unanswered ? (lead.unansweredStreak ?? 0) + 1 : 0;
  if (!unanswered && outcome !== InteractionOutcome.ANSWERED_NOT_NOW) {
    lead.heat = ['VISIT_BOOKED', 'OFFER_SENT', 'NEGOTIATING', 'MEETING_BOOKED', 'RESERVED'].includes(outcome)
      ? 'HOT'
      : lead.heat === 'COLD'
        ? 'WARM'
        : lead.heat;
  }
  lead.updatedAt = new Date(Math.max(at, ms(lead.updatedAt) ?? 0));
  syncNextTask(ds, ctx);
  return interactionId;
}

function addNote(ds: DemoDataset, ctx: DemoLeadContext, content: string, at: number): void {
  const noteId = faker.string.uuid();
  const authorId = ctx.row.assignedUserId!;
  ds.notes.push({
    id: noteId,
    tenantId: ds.tenantId,
    leadId: ctx.row.id,
    authorId,
    content,
    createdAt: new Date(at),
  });
  ds.activities.push({
    tenantId: ds.tenantId,
    leadId: ctx.row.id,
    actorUserId: authorId,
    eventType: LeadActivityEventType.NOTE_ADDED,
    metadata: { noteId },
    createdAt: new Date(at),
  });
}

function dealMeta(ds: DemoDataset, deal: DemoDealRow) {
  const ctx = ds.leads.find((lead) => lead.row.id === deal.leadId);
  return {
    dealId: deal.id,
    price: Number(deal.price),
    currency: 'EGP',
    unitType: deal.unitType,
    projectName: ctx?.mainProject.name ?? null,
  };
}

/** Closes an open lead as won at `at`: the reservation meeting, stage move, deal and note. */
export function winLead(ds: DemoDataset, ctx: DemoLeadContext, at: number): DemoDealRow {
  const lead = ctx.row;
  const actor = lead.assignedUserId!;
  const fromStage = ctx.openStages[stageIndex(ctx)];
  const now = ds.clock.now;

  // The reservation meeting ends just before the move (never before opening time).
  const meetingAt = ds.clock.isWorking(at - 20 * MINUTE) ? at - 20 * MINUTE : at - MINUTE;
  logTouch(ds, ctx, 'MEETING', InteractionOutcome.RESERVED, meetingAt, null);
  ds.activities.push({
    tenantId: ds.tenantId,
    leadId: lead.id,
    actorUserId: actor,
    eventType: LeadActivityEventType.STAGE_CHANGED,
    metadata: {
      fromStageId: fromStage.id,
      fromStageName: fromStage.name,
      toStageId: ctx.wonStage.id,
      toStageName: ctx.wonStage.name,
      isClosedTransition: true,
      closeType: ctx.wonStage.closeType,
    },
    createdAt: new Date(at),
  });

  const soldPrice = roundTo(ctx.price * faker.number.float({ min: 0.95, max: 1 }), 10_000);
  const commissionPct = faker.helpers.arrayElement([1.5, 2, 2, 2.5]);
  const deal: DemoDealRow = {
    id: faker.string.uuid(),
    tenantId: ds.tenantId,
    leadId: lead.id,
    projectId: ctx.mainProject.id,
    agentId: actor,
    unitType: ctx.unit,
    unitCode: `${faker.string.alpha({ length: 1, casing: 'upper' })}${faker.number.int({ min: 1, max: 12 })}-${faker.number.int({ min: 101, max: 1204 })}`,
    price: new Prisma.Decimal(soldPrice),
    currency: 'EGP',
    downPaymentPct: new Prisma.Decimal(faker.helpers.arrayElement([5, 10, 10, 15])),
    paymentPlan: ctx.plan,
    commissionPct: new Prisma.Decimal(commissionPct),
    commissionAmount: new Prisma.Decimal(Math.round((soldPrice * commissionPct) / 100)),
    status: 'RESERVED',
    reservedAt: new Date(at),
    contractedAt: null,
    expectedContractAt: new Date(ds.clock.inWork(at + faker.number.int({ min: 7, max: 21 }) * DAY)),
    createdByUserId: actor,
    createdAt: new Date(at),
    updatedAt: new Date(at),
  };
  ds.deals.push(deal);
  ds.activities.push({
    tenantId: ds.tenantId,
    leadId: lead.id,
    actorUserId: actor,
    eventType: LeadActivityEventType.DEAL_RESERVED,
    metadata: dealMeta(ds, deal),
    createdAt: new Date(at + MINUTE),
  });
  addNote(
    ds,
    ctx,
    fillTemplate(faker.helpers.arrayElement(WON_NOTES), {
      project: ctx.mainProject.name,
      unit: ctx.unit,
      budget: formatEgp(soldPrice),
      plan: ctx.plan,
    }),
    Math.min(at + 15 * MINUTE, now - MINUTE),
  );

  for (const interest of ds.interests) {
    if (interest.leadId === lead.id && interest.projectId === ctx.mainProject.id) {
      interest.interestLevel = InterestLevel.HOT;
    }
  }
  lead.pipelineStageId = ctx.wonStage.id;
  lead.stageEnteredAt = new Date(at);
  lead.closedAt = new Date(at);
  lead.heat = 'COLD';
  lead.nextTaskDueAt = null;
  lead.updatedAt = new Date(at);
  ctx.summary.outcome = 'WON';
  ctx.summary.closedAt = new Date(at);
  ctx.summary.stageName = ctx.wonStage.name;
  return deal;
}

/** Signs the contract of a reserved deal at `at`. */
export function contractDeal(ds: DemoDataset, deal: DemoDealRow, at: number): void {
  deal.status = 'CONTRACTED';
  deal.contractedAt = new Date(at);
  deal.expectedContractAt = null;
  deal.updatedAt = new Date(at);
  ds.activities.push({
    tenantId: ds.tenantId,
    leadId: deal.leadId,
    actorUserId: deal.agentId ?? null,
    eventType: LeadActivityEventType.DEAL_CONTRACTED,
    metadata: dealMeta(ds, deal),
    createdAt: new Date(at),
  });
}

/** Open leads the owner is negotiating (visit done or later), oldest first. */
function winnableLeads(ds: DemoDataset, before: number, used: Set<string>): DemoLeadContext[] {
  return ds.leads
    .filter(
      (ctx) =>
        isOpenLead(ctx) &&
        !used.has(ctx.row.id) &&
        ctx.row.assignedUserId &&
        stageIndex(ctx) >= 2 &&
        ms(ctx.row.createdAt)! < before - 10 * DAY &&
        (ms(ctx.row.lastContactedAt) ?? 0) < before - 2 * HOUR,
    )
    .sort((a, b) => stageIndex(b) - stageIndex(a) || ms(a.row.createdAt)! - ms(b.row.createdAt)!);
}

/** Picks a candidate, preferring `agentId`, then agents not served yet. */
function pickFor<T>(
  items: T[],
  ownerOf: (item: T) => string | null | undefined,
  agentId: string | undefined,
  served: Set<string>,
): T | undefined {
  return (
    (agentId ? items.find((item) => ownerOf(item) === agentId) : undefined) ??
    items.find((item) => !served.has(ownerOf(item) ?? '')) ??
    items[0]
  );
}

/**
 * The current calendar month (workspace time zone) gets at least `wins`
 * reservations and `contracts` signed contracts, the first of each for
 * `focusAgentId`. On the 1st they all happen today, before "now".
 */
export function ensureMonthToDateSales(
  ds: DemoDataset,
  options: { wins: number; contracts: number; focusAgentId: string },
): { reserved: number; contracted: number } {
  const { clock } = ds;
  const now = clock.now;
  const monthStart = clock.dayStart(now, 1 - Number(new Intl.DateTimeFormat('en-CA', {
    timeZone: clock.schedule.timeZone,
    day: 'numeric',
  }).format(new Date(now))));
  const until = now - 10 * MINUTE;

  const reservedSoFar = ds.deals.filter((d) => ms(d.reservedAt)! >= monthStart).length;
  // The focus agent gets one of each, unless they already have one this month.
  const focusReserved = ds.deals.some(
    (d) => d.agentId === options.focusAgentId && ms(d.reservedAt)! >= monthStart,
  );
  const focusContracted = ds.deals.some(
    (d) => d.agentId === options.focusAgentId && (ms(d.contractedAt) ?? 0) >= monthStart,
  );
  const winTimes = spreadTimes(ds, monthStart, until, Math.max(0, options.wins - reservedSoFar));
  const used = new Set<string>();
  const served = new Set<string>();
  winTimes.forEach((at, index) => {
    const candidate = pickFor(
      winnableLeads(ds, at, used),
      (ctx) => ctx.row.assignedUserId,
      index === 0 && !focusReserved ? options.focusAgentId : undefined,
      served,
    );
    if (!candidate) return;
    used.add(candidate.row.id);
    served.add(candidate.row.assignedUserId!);
    winLead(ds, candidate, at);
  });

  const contractedSoFar = ds.deals.filter((d) => (ms(d.contractedAt) ?? 0) >= monthStart).length;
  const contractTimes = spreadTimes(ds, monthStart, until, Math.max(0, options.contracts - contractedSoFar));
  const servedContracts = new Set<string>();
  contractTimes.forEach((at, index) => {
    const reserved = ds.deals
      .filter((d) => d.status === 'RESERVED' && ms(d.reservedAt)! < at - 5 * DAY)
      .sort((a, b) => ms(a.reservedAt)! - ms(b.reservedAt)!);
    const deal = pickFor(
      reserved,
      (d) => d.agentId,
      index === 0 && !focusContracted ? options.focusAgentId : undefined,
      servedContracts,
    );
    if (!deal) return;
    servedContracts.add(deal.agentId ?? '');
    contractDeal(ds, deal, at);
  });

  return {
    reserved: ds.deals.filter((d) => ms(d.reservedAt)! >= monthStart).length,
    contracted: ds.deals.filter((d) => (ms(d.contractedAt) ?? 0) >= monthStart).length,
  };
}

/** Today's working window so far, or the last hour and a half when it has not started. */
function todaySoFar(ds: DemoDataset): { from: number; to: number; inHours: boolean } {
  const { clock } = ds;
  const now = clock.now;
  const window = clock.window(now);
  if (window && now > window.start + 30 * MINUTE) {
    return { from: window.start + 5 * MINUTE, to: Math.min(now, window.end) - 5 * MINUTE, inHours: true };
  }
  return { from: now - 100 * MINUTE, to: now - 5 * MINUTE, inHours: false };
}

export interface BadgeUnlock {
  key: string;
  name: string;
  level: number;
  label: string;
  value: number;
  unlockedAt: Date;
}

/**
 * The deal badges ("Deal maker", "Referral magnet") the agent has reached,
 * each level with the moment it was reached, oldest first.
 *
 * "Referral magnet" is unlocked today: the agent's won leads are re-sourced
 * (a few between Referral and `otherSourceId`) so they have one referral deal
 * short of the top level, and a referred client in negotiation reserves today.
 */
export function shapeDealBadges(
  ds: DemoDataset,
  agentId: string,
  options: { referralSourceId: string; otherSourceId: string; sourceNames: ReadonlyMap<string, string> },
): BadgeUnlock[] {
  const leadOf = (leadId: string) => ds.leads.find((ctx) => ctx.row.id === leadId)!;
  const isReferral = (leadId: string) => leadOf(leadId).row.sourceId === options.referralSourceId;
  const badges = [
    { definition: getAchievement(ACHIEVEMENT_KEYS.DEALS)!, counts: (_: DemoDealRow) => true },
    { definition: getAchievement(ACHIEVEMENT_KEYS.REFERRAL_MAGNET)!, counts: (d: DemoDealRow) => isReferral(d.leadId) },
  ];
  const dealsFor = (counts: (d: DemoDealRow) => boolean) =>
    ds.deals
      .filter((d) => d.agentId === agentId && d.status !== 'CANCELLED' && counts(d))
      .sort((a, b) => ms(a.reservedAt)! - ms(b.reservedAt)!);
  const resource = (ctx: DemoLeadContext, sourceId: string) => {
    ctx.row.sourceId = sourceId;
    for (const activity of ds.activities) {
      if (activity.leadId === ctx.row.id && activity.eventType === LeadActivityEventType.LEAD_CREATED) {
        activity.metadata = { source: options.sourceNames.get(sourceId) ?? null };
      }
    }
  };

  const { from, to } = todaySoFar(ds);
  const [at] = spreadTimes(ds, from, to, 1);
  const closing = winnableLeads(ds, at, new Set()).find((ctx) => ctx.row.assignedUserId === agentId);
  if (closing) {
    const target = getAchievement(ACHIEVEMENT_KEYS.REFERRAL_MAGNET)!.levels.at(-1)!.threshold - 1;
    const won = dealsFor(() => true);
    const referral = won.filter((d) => isReferral(d.leadId));
    if (referral.length > target) {
      for (const deal of referral.slice(target)) resource(leadOf(deal.leadId), options.otherSourceId);
    } else {
      const others = won.filter((d) => !isReferral(d.leadId));
      for (let i = 0; i < target - referral.length && i < others.length; i++) {
        // Spread over the history, so the lower level was reached long ago.
        const deal = others[Math.floor((i * others.length) / (target - referral.length))];
        resource(leadOf(deal.leadId), options.referralSourceId);
      }
    }
    resource(closing, options.referralSourceId);
    winLead(ds, closing, at);
  }

  return badges
    .flatMap(({ definition, counts }) => {
      const deals = dealsFor(counts);
      return definition.levels
        .filter((level) => level.threshold <= deals.length)
        .map((level) => ({
          key: definition.key,
          name: definition.name,
          level: level.level,
          label: level.label,
          value: level.threshold,
          unlockedAt: new Date(ms(deals[level.threshold - 1].reservedAt)!),
        }));
    })
    .sort((a, b) => a.unlockedAt.getTime() - b.unlockedAt.getTime());
}

const TODAY_PLAN: ReadonlyArray<[InteractionChannel, readonly InteractionOutcome[]]> = [
  ['CALL', ['ANSWERED_INTERESTED', 'CALLBACK_REQUESTED', 'NO_ANSWER', 'VISIT_BOOKED']],
  ['WHATSAPP', ['ANSWERED_INTERESTED', 'OFFER_SENT', 'CALLBACK_REQUESTED']],
  ['CALL', ['ANSWERED_INTERESTED', 'ANSWERED_NOT_NOW', 'NO_ANSWER', 'MEETING_BOOKED']],
  ['CALL', ['CALLBACK_REQUESTED', 'ANSWERED_INTERESTED', 'BUSY']],
  ['WHATSAPP', ['ANSWERED_INTERESTED', 'VISIT_BOOKED', 'NO_ANSWER']],
  ['MEETING', ['NEGOTIATING', 'OFFER_SENT']],
];

/**
 * The agent's day so far: a call or WhatsApp every half hour or so on leads
 * whose next step was due, each closing that step and planning the next one.
 */
export function shapeAgentToday(ds: DemoDataset, agentId: string): number {
  const { clock } = ds;
  const { from, to, inHours } = todaySoFar(ds);
  const hours = Math.max(0, (to - from) / HOUR);
  const count = inHours ? Math.min(18, Math.max(5, Math.round(hours * 2.2))) : 4;
  const times = spreadTimes(ds, from, to, count);
  const todayEnd = clock.dayStart(clock.now, 1);

  const dueOf = (ctx: DemoLeadContext) => {
    const dues = openTasksOf(ds, ctx.row.id).map((task) => ms(task.dueAt)!);
    return dues.length ? Math.min(...dues) : Number.POSITIVE_INFINITY;
  };
  const candidates = ds.leads
    .filter(
      (ctx) =>
        isOpenLead(ctx) &&
        ctx.row.assignedUserId === agentId &&
        ctx.row.firstContactedAt &&
        (ms(ctx.row.lastContactedAt) ?? 0) < from - HOUR,
    )
    .sort((a, b) => {
      const dueA = dueOf(a);
      const dueB = dueOf(b);
      const todayA = dueA < todayEnd ? 0 : 1;
      const todayB = dueB < todayEnd ? 0 : 1;
      return todayA - todayB || dueA - dueB;
    });

  let logged = 0;
  times.forEach((at, index) => {
    const ctx = candidates[index];
    if (!ctx) return;
    const [channel, outcomes] = TODAY_PLAN[index % TODAY_PLAN.length];
    const outcome = faker.helpers.arrayElement(outcomes);
    let next = defaultNextStep(ds, outcome, at);
    // A callback asked for "later today" keeps something on today's plan.
    if (next && outcome === InteractionOutcome.CALLBACK_REQUESTED) {
      const window = clock.window(at);
      const later = at + faker.number.int({ min: 90, max: 200 }) * MINUTE;
      if (window && later < window.end - 15 * MINUTE) next = { ...next, dueAt: later };
    }
    logTouch(ds, ctx, channel, outcome, at, next);
    if (outcome === InteractionOutcome.VISIT_BOOKED || outcome === InteractionOutcome.OFFER_SENT) {
      addNote(
        ds,
        ctx,
        outcome === InteractionOutcome.VISIT_BOOKED
          ? `Visit booked at the ${ctx.mainProject.name} sales center.`
          : `Sent the ${ctx.mainProject.name} offer: ${ctx.unit}, ${ctx.plan}.`,
        at + 4 * MINUTE,
      );
    }
    logged += 1;
  });
  return logged;
}

/**
 * The agent's streak (Today screen rules): `days` working days in a row before
 * today with ≥ 80% of their due tasks done, and the day before them missed.
 * Open tasks from the streak days move to earlier today (still overdue), and
 * the break day gets follow-ups that were never done if it needs them.
 */
export function shapeAgentStreak(ds: DemoDataset, agentId: string, days = 4): number {
  const { clock } = ds;
  const now = clock.now;
  const today = clock.dayStart(now);
  const dayOf = (t: number) => clock.dayStart(t);
  const workingDaysBack: number[] = [];
  for (let back = 1; workingDaysBack.length < days + 3 && back <= 30; back++) {
    const day = clock.dayStart(now, -back);
    if (clock.isWorkingDay(day + 12 * HOUR)) workingDaysBack.push(day);
  }
  const horizon = workingDaysBack[workingDaysBack.length - 1];
  const mine = () => ds.tasks.filter((task) => task.assigneeId === agentId && task.status !== TaskStatus.CANCELLED);
  const touchedLeads = new Set<string>();

  // Done late or early: due on the day it was done (rescheduled the same day).
  for (const task of mine()) {
    const done = ms(task.completedAt);
    if (task.status !== TaskStatus.DONE || done === null || done < horizon) continue;
    const due = ms(task.dueAt)!;
    if (dayOf(due) === dayOf(done)) continue;
    const window = clock.window(done);
    const earliest = window ? Math.min(window.start, done) : dayOf(done);
    task.dueAt = new Date(Math.max(earliest, done - faker.number.int({ min: 10, max: 90 }) * MINUTE));
    if (ms(task.createdAt)! > ms(task.dueAt)!) task.createdAt = new Date(ms(task.dueAt)! - 2 * HOUR);
  }

  const todayWindow = clock.window(now);
  const canMoveToToday = todayWindow !== null && now > todayWindow.start + 20 * MINUTE;
  const pending: DemoTaskRow[] = [];
  let counted = 0;
  let breakDay: number | null = null;
  for (const day of workingDaysBack) {
    const due = mine().filter((task) => dayOf(ms(task.dueAt)!) === day);
    if (counted >= days) {
      if (due.length > 0 || pending.length > 0) {
        breakDay = day;
        break;
      }
      continue;
    }
    // On the streak days nothing was skipped.
    for (const task of due.filter((t) => t.status === TaskStatus.SKIPPED)) {
      ds.tasks.splice(ds.tasks.indexOf(task), 1);
    }
    for (const task of due.filter((t) => t.status === TaskStatus.OPEN)) {
      touchedLeads.add(task.leadId ?? '');
      if (canMoveToToday) {
        task.dueAt = new Date(
          todayWindow.start + faker.number.int({ min: 5, max: Math.max(6, Math.floor((now - todayWindow.start) / MINUTE) - 10) }) * MINUTE,
        );
      } else {
        pending.push(task);
      }
    }
    if (due.some((task) => task.status === TaskStatus.DONE)) counted += 1;
  }

  if (breakDay !== null) {
    const window = clock.window(breakDay + 12 * HOUR)!;
    const placeOnBreakDay = () =>
      new Date(window.start + faker.number.int({ min: 20, max: Math.floor((window.end - window.start) / MINUTE) - 20 }) * MINUTE);
    for (const task of pending) {
      task.dueAt = placeOnBreakDay();
      if (ms(task.createdAt)! > ms(task.dueAt)!) task.createdAt = new Date(ms(task.dueAt)! - DAY);
    }
    const dueThatDay = () => mine().filter((task) => dayOf(ms(task.dueAt)!) === breakDay);
    const doneThatDay = () =>
      dueThatDay().filter(
        (task) => task.status === TaskStatus.DONE && ms(task.completedAt)! < breakDay! + DAY,
      );
    const qualifies = () => {
      const due = dueThatDay().length;
      return due > 0 && doneThatDay().length / due >= STREAK_THRESHOLD;
    };
    // A couple of follow-ups planned for that day and never done (still open now)…
    let missing = dueThatDay().length === 0 ? 1 : qualifies() ? 2 : 0;
    const spare = ds.leads.filter(
      (ctx) =>
        isOpenLead(ctx) &&
        ctx.row.assignedUserId === agentId &&
        ctx.row.firstContactedAt &&
        ms(ctx.row.lastContactedAt)! < breakDay! &&
        openTasksOf(ds, ctx.row.id).length === 0,
    );
    for (const ctx of spare) {
      if (missing <= 0) break;
      ds.tasks.push({
        id: faker.string.uuid(),
        tenantId: ds.tenantId,
        leadId: ctx.row.id,
        assigneeId: agentId,
        createdByUserId: agentId,
        type: TaskType.CALL,
        title: 'Follow up',
        dueAt: placeOnBreakDay(),
        priority: TaskPriority.NORMAL,
        origin: TaskOrigin.SELF,
        status: TaskStatus.OPEN,
        createdAt: new Date(ms(ctx.row.lastContactedAt)!),
      });
      touchedLeads.add(ctx.row.id);
      missing -= 1;
    }
    // …and the rest of that day's plan was skipped (the calls still happened).
    const done = doneThatDay().sort((a, b) => ms(b.completedAt)! - ms(a.completedAt)!);
    while (qualifies() && done.length > 0) {
      const task = done.shift()!;
      task.status = TaskStatus.SKIPPED;
      task.skipReason = faker.helpers.arrayElement(SKIP_REASONS);
      task.completedInteractionId = null;
    }
  }

  for (const ctx of ds.leads) {
    if (touchedLeads.has(ctx.row.id)) syncNextTask(ds, ctx);
  }
  return computeTodayStreak(ds, agentId, today);
}

/**
 * Keeps part of today's plan open, so the ring shows progress rather than
 * "done" when the demo starts: moves upcoming follow-ups to later today.
 */
export function keepTodayOpen(ds: DemoDataset, agentId: string): void {
  const { clock } = ds;
  const now = clock.now;
  const today = clock.dayStart(now);
  const tomorrow = clock.dayStart(now, 1);
  const window = clock.window(now);
  if (!window || now > window.end - 45 * MINUTE) return;
  const mine = ds.tasks.filter((task) => task.assigneeId === agentId);
  const doneToday = mine.filter(
    (task) => task.status === TaskStatus.DONE && ms(task.completedAt)! >= today && ms(task.completedAt)! < tomorrow,
  ).length;
  const openToday = mine.filter(
    (task) => task.status === TaskStatus.OPEN && ms(task.dueAt)! < tomorrow,
  ).length;
  let needed = Math.max(0, Math.ceil(doneToday * 0.4) - openToday);
  const later = mine
    .filter((task) => task.status === TaskStatus.OPEN && ms(task.dueAt)! >= tomorrow && task.type === TaskType.CALL)
    .sort((a, b) => ms(a.dueAt)! - ms(b.dueAt)!);
  for (const task of later) {
    if (needed <= 0) break;
    const from = Math.max(now + 20 * MINUTE, window.start);
    task.dueAt = new Date(from + faker.number.float({ min: 0, max: 1 }) * (window.end - 15 * MINUTE - from));
    const ctx = ds.leads.find((lead) => lead.row.id === task.leadId);
    if (ctx) syncNextTask(ds, ctx);
    needed -= 1;
  }
}

/** Today's streak exactly as the Today screen computes it (for the seed log). */
export function computeTodayStreak(ds: DemoDataset, agentId: string, today: number): number {
  const { clock } = ds;
  const byDay = new Map<number, { due: number; done: number }>();
  for (const task of ds.tasks) {
    if (task.assigneeId !== agentId || task.status === TaskStatus.CANCELLED) continue;
    const day = clock.dayStart(ms(task.dueAt)!);
    const entry = byDay.get(day) ?? { due: 0, done: 0 };
    entry.due += 1;
    const completed = ms(task.completedAt);
    if (task.status === TaskStatus.DONE && completed !== null && completed <= clock.dayStart(day + 12 * HOUR, 1)) {
      entry.done += 1;
    }
    byDay.set(day, entry);
  }
  let streak = 0;
  for (let offset = 0; offset <= 60; offset++) {
    const day = clock.dayStart(today + 12 * HOUR, -offset);
    if (!clock.isWorkingDay(day + 12 * HOUR)) continue;
    const entry = byDay.get(day);
    if (!entry || entry.due === 0) continue;
    const ok = entry.done / entry.due >= STREAK_THRESHOLD;
    if (offset === 0) {
      if (ok) streak += 1;
      continue;
    }
    if (!ok) break;
    streak += 1;
  }
  return streak;
}
