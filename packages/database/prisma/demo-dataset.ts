/**
 * Demo CRM dataset for a seeded workspace.
 *
 * Generates a believable history so every dashboard widget has something to
 * say: steady growth with a weekly rhythm and ad-campaign spikes, sources that
 * differ in volume *and* quality, agents that differ in speed and win rate,
 * full stage journeys (with STAGE_CHANGED activities the trend and
 * closing-time queries read), stale and unassigned leads, and project interest
 * that follows typical price bands.
 *
 * Timing follows the workspace's working hours: leads arrive at any hour
 * (evening ads), but assignments, calls, WhatsApps, visits, stage moves and
 * tasks happen inside the workday, so first-reply times and the activity
 * heatmap look like a real sales floor.
 *
 * Everything is relative to the dataset's "now" so the 7/30/90-day windows are
 * always full, and seeded through faker so a run is reproducible for a given
 * day. `generateDemoDataset` builds the rows in memory (so the seed can shape
 * the demo agent's day before saving), `writeDemoDataset` saves them.
 */
import { faker } from '@faker-js/faker';
import {
  InteractionChannel,
  InteractionOutcome,
  InterestLevel,
  LeadActivityEventType,
  LeadStatus,
  PipelineCloseType,
  Prisma,
  TaskOrigin,
  TaskPriority,
  TaskStatus,
  TaskType,
  type PrismaClient,
} from '@prisma/client';
import { normalizePhone } from '@crmpro/shared/leads';
import {
  addWorkingMinutes,
  computeLeadHeat,
  getZonedParts,
  isWorkingTime,
  NEXT_STEP_DEFAULTS,
  nextWorkingStart,
  workingMinutesBetween,
  zonedTimeToUtc,
  type WorkSchedule,
} from '@crmpro/shared/workflow';

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

export const DEMO_HISTORY_DAYS = 240;

/** Rule R1's first-contact SLA (TenantSettings default), in working minutes. */
const FIRST_CONTACT_SLA_MINUTES = 15;

// ---------------------------------------------------------------------------
// Inputs
// ---------------------------------------------------------------------------

export interface DemoAgentProfile {
  userId: string;
  /** Relative share of new leads routed to this person. */
  capacity: number;
  /** Multiplier on the base win probability. */
  skill: number;
  /** Typical working minutes from assignment to the first call/WhatsApp. */
  responseMinutes: number;
  /** Leads created before this many days ago are never routed to them. */
  joinedDaysAgo?: number;
}

export interface DemoSourceProfile {
  name: string;
  /** Share of lead volume. */
  volume: number;
  /** Multiplier on the base win probability. */
  quality: number;
  /** Optional campaign bursts: [startDaysAgo, endDaysAgo, multiplier]. */
  campaigns?: ReadonlyArray<readonly [number, number, number]>;
}

export interface DemoProjectProfile {
  id: string;
  name: string;
  popularity: number;
  /** Typical unit price band in EGP. */
  priceMin: number;
  priceMax: number;
  /** Unit types sold there (values of the "Unit type" custom field). */
  units: readonly string[];
  /** Delivery year, or 'Ready to move'. */
  delivery: string;
}

export interface DemoStage {
  id: string;
  name: string;
  isClosed: boolean;
  closeType: PipelineCloseType | null;
}

export interface DemoPipelineInput {
  pipelineId: string;
  /** Ordered stages: open stages first, then the WON and LOST stages. */
  stages: DemoStage[];
  /** Approximate lead count to generate. */
  targetLeads: number;
  historyDays: number;
}

export interface DemoDatasetInput {
  tenantId: string;
  ownerId: string;
  managerIds: string[];
  agents: DemoAgentProfile[];
  sources: Array<DemoSourceProfile & { id: string }>;
  projects: DemoProjectProfile[];
  pipelines: DemoPipelineInput[];
  /** Display names, for timeline metadata ("Assigned to Mona Adel"). */
  userNames: Map<string, string>;
  /** Tenant lost reasons by name (DEFAULT_LOST_REASONS). */
  lostReasons: Map<string, string>;
  /** The workspace's working hours (TenantSettings). */
  schedule: WorkSchedule;
  /** The dataset's "now" (ms). Default: the real now. */
  now?: number;
  /** Fill the demo custom fields (unit_type, bedrooms, …) on each lead. */
  customFields?: boolean;
}

export interface DemoLeadSummary {
  id: string;
  fullName: string;
  assignedUserId: string | null;
  createdAt: Date;
  outcome: 'WON' | 'LOST' | 'OPEN';
  closedAt: Date | null;
  stageName: string;
}

export type DemoLeadRow = Prisma.LeadCreateManyInput & { id: string };
export type DemoTaskRow = Prisma.TaskCreateManyInput & { id: string };
export type DemoDealRow = Prisma.DealCreateManyInput & { id: string };
export type DemoInteractionRow = Prisma.InteractionCreateManyInput & {
  id: string;
};

/** One generated lead and what the seed needs to change it later. */
export interface DemoLeadContext {
  row: DemoLeadRow;
  summary: DemoLeadSummary;
  openStages: DemoStage[];
  wonStage: DemoStage;
  mainProject: DemoProjectProfile;
  projectIds: string[];
  unit: string;
  price: number;
  plan: string;
}

export interface DemoDataset {
  tenantId: string;
  clock: DemoClock;
  leads: DemoLeadContext[];
  activities: Prisma.LeadActivityCreateManyInput[];
  notes: Prisma.LeadNoteCreateManyInput[];
  interests: Prisma.LeadProjectInterestCreateManyInput[];
  interactions: DemoInteractionRow[];
  tasks: DemoTaskRow[];
  deals: DemoDealRow[];
}

// ---------------------------------------------------------------------------
// Static vocabulary
// ---------------------------------------------------------------------------

const MALE_FIRST = [
  'Ahmed', 'Mohamed', 'Mahmoud', 'Mostafa', 'Omar', 'Youssef', 'Karim',
  'Hassan', 'Ali', 'Amr', 'Tarek', 'Sherif', 'Hossam', 'Khaled', 'Islam',
  'Ibrahim', 'Waleed', 'Hany', 'Ayman', 'Sameh', 'Ziad', 'Adham', 'Marwan',
  'Bassem', 'Ehab', 'Ramy', 'Fady', 'Mina', 'Kirollos', 'Hesham',
  'Nader', 'Yasser', 'Wael', 'Essam', 'Moataz', 'Abdelrahman', 'Belal',
] as const;

const FEMALE_FIRST = [
  'Nour', 'Mariam', 'Salma', 'Yasmin', 'Hana', 'Farida', 'Malak', 'Rana',
  'Dina', 'Heba', 'Aya', 'Mona', 'Reem', 'Nada', 'Sara', 'Habiba', 'Laila',
  'Rania', 'Ghada', 'Noha', 'Shereen', 'Marwa', 'Engy', 'Nesma', 'Mai',
  'Doaa', 'Basma', 'Jana', 'Lobna', 'Christine', 'Marina', 'Nermeen',
] as const;

const FAMILY = [
  'Hassan', 'Mohamed', 'Ali', 'Ibrahim', 'Mahmoud', 'Mostafa', 'Abdelaziz',
  'El-Sayed', 'Fathy', 'Kamal', 'Saleh', 'Farouk', 'Mansour', 'Shawky',
  'Abdelfattah', 'Ramadan', 'Soliman', 'Zaki', 'Hamdy', 'Gamal', 'Nabil',
  'Lotfy', 'Fawzy', 'Ezzat', 'Helmy', 'Sabry', 'Adel', 'Samir', 'Tawfik',
  'Hegazy', 'El-Masry', 'Naguib', 'Wahba', 'Girgis', 'Rizk', 'Morsy',
  'Badawy', 'Shalaby', 'Osman', 'Yehia', 'Khalil', 'Sharaf',
] as const;

const EMAIL_DOMAINS = [
  'gmail.com', 'gmail.com', 'gmail.com', 'yahoo.com', 'hotmail.com',
  'outlook.com', 'icloud.com',
] as const;

const OCCUPATIONS = [
  'Engineer', 'Doctor', 'Pharmacist', 'Accountant', 'Business owner', 'Teacher',
  'Software developer', 'Lawyer', 'Bank employee', 'Works abroad (KSA)', 'Works abroad (UAE)',
  'Marketing manager', 'Architect', 'Dentist', 'Retired', 'Civil servant', 'Sales manager',
] as const;

const RESIDENCE_AREAS = [
  'Nasr City', 'Heliopolis', 'Maadi', 'New Cairo', 'Sheikh Zayed', '6th of October',
  'Mohandessin', 'Dokki', 'Zamalek', 'Shorouk', 'Obour', 'Ain Shams', 'Shubra', 'Alexandria',
  'Mansoura', 'Tanta', 'Riyadh (KSA)', 'Dubai (UAE)',
] as const;

/** First answered touch, by channel: a "Called" note only follows a call. */
const FIRST_TOUCH_NOTES: Readonly<Record<'CALL' | 'WHATSAPP', readonly string[]>> = {
  CALL: [
    'Called — interested in {unit} at {project}. Wants a brochure on WhatsApp.',
    'Called — asked about delivery dates and maintenance fees at {project}.',
    'Called — prefers ground floor with garden. Budget around {budget}.',
    'Called — currently renting in Nasr City, looking to move within a year.',
    'Called — comparing {project} with another compound. Price is the main concern.',
    'Called — asked for 10% down payment options over 8 years.',
    'Called — works abroad (KSA), prefers WhatsApp during the week.',
  ],
  WHATSAPP: [
    'Sent the {project} price list on WhatsApp. Will review with family.',
    'Shared the {project} brochure and payment plan on WhatsApp.',
    'Replied on WhatsApp — wants {unit} options around {budget}.',
  ],
};

const PROGRESS_NOTES = [
  'Site visit booked for Saturday at the {project} sales center.',
  'Visited {project} with spouse — liked the clubhouse and phase 2 units.',
  'Sent payment plan: {plan}. Waiting for feedback.',
  'Asked for a discount on cash payment. Escalated to manager.',
  'Shortlisted two units in {project}. Wants to see finishing samples.',
  'Will decide after selling current apartment.',
  'Requested a comparison sheet between {project} and nearby launches.',
  'Follow-up: still interested, waiting on bank transfer timing.',
] as const;

export const WON_NOTES = [
  'Reservation paid for {unit} at {project}. Contract signing next week.',
  'Reserved {unit} at {project}, {plan}. Collecting documents for the contract.',
  'Deal closed at {project}. Client asked about the referral bonus.',
] as const;

/** Lost reason (by DEFAULT_LOST_REASONS name), how often, and a typical note. */
const LOST_REASONS: ReadonlyArray<{ reason: string; weight: number; note: string }> = [
  { reason: 'Budget too low', weight: 6, note: 'Budget well below current prices in this area.' },
  { reason: 'Bought elsewhere', weight: 4, note: 'Bought through another broker.' },
  { reason: 'Postponed decision', weight: 4, note: 'Decided to wait a year before buying.' },
  { reason: 'Wants ready-to-move', weight: 2, note: 'Wants delivery within 12 months.' },
  { reason: 'Payment plan not suitable', weight: 2, note: 'Needs a longer installment plan.' },
  { reason: 'Location not suitable', weight: 1.5, note: 'Prefers West Cairo / Zayed.' },
  { reason: 'Fake or duplicate lead', weight: 1.5, note: 'Fake number from the ad form.' },
];

/** Outcome of the touch that moves a lead into open stage #i (0-based). */
export const STAGE_ENTRY_OUTCOMES: ReadonlyArray<ReadonlyArray<[InteractionChannel, InteractionOutcome]>> = [
  [['CALL', 'ANSWERED_INTERESTED']],
  [['CALL', 'ANSWERED_INTERESTED'], ['WHATSAPP', 'ANSWERED_INTERESTED']],
  [['CALL', 'MEETING_BOOKED'], ['CALL', 'VISIT_BOOKED'], ['WHATSAPP', 'VISIT_BOOKED']],
  [['SITE_VISIT', 'VISIT_DONE'], ['MEETING', 'OFFER_SENT'], ['WHATSAPP', 'OFFER_SENT']],
  [['CALL', 'NEGOTIATING'], ['MEETING', 'NEGOTIATING']],
];

const TASK_TYPE_FOR_CHANNEL: Record<InteractionChannel, TaskType> = {
  CALL: 'CALL',
  WHATSAPP: 'WHATSAPP',
  MEETING: 'MEETING',
  SITE_VISIT: 'SITE_VISIT',
  VIDEO_CALL: 'CALL',
  EMAIL: 'OTHER',
  SMS: 'OTHER',
};

export const UNANSWERED: readonly InteractionOutcome[] = ['NO_ANSWER', 'BUSY', 'SWITCHED_OFF'];

export const SKIP_REASONS = [
  'Client is travelling, will call next week',
  'Client asked for a call after the weekend',
  'Waiting for the new price list',
  'Spoke to the client on another lead',
] as const;

const PLANS = [
  '10% down, 8 years',
  '5% down, 10 years',
  '15% down, 6 years',
  '20% down, 7 years',
  'cash with 25% discount',
] as const;

export const PREFERRED_FLOORS = ['Ground with garden', 'Middle floors', 'Top floor', 'No preference'] as const;

const BEDROOMS: Readonly<Record<string, readonly number[]>> = {
  Apartment: [2, 3, 3],
  Duplex: [3, 4],
  Penthouse: [3, 4],
  Townhouse: [3, 4],
  'Twin House': [4],
  Villa: [4, 5],
  Chalet: [2, 3],
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

export function weightedPick<T>(items: readonly T[], weight: (item: T) => number): T {
  const weights = items.map((i) => Math.max(0, weight(i)));
  const total = weights.reduce((a, b) => a + b, 0);
  let r = faker.number.float({ min: 0, max: total });
  for (let i = 0; i < items.length; i++) {
    r -= weights[i];
    if (r <= 0) return items[i];
  }
  return items[items.length - 1];
}

/** Log-normal-ish value around a median (same unit as the median). */
export function lognormal(median: number, spread = 0.9): number {
  const z =
    Math.sqrt(-2 * Math.log(faker.number.float({ min: 1e-6, max: 1 }))) *
    Math.cos(2 * Math.PI * faker.number.float({ min: 0, max: 1 }));
  return median * Math.exp(z * spread);
}

export function fillTemplate(
  template: string,
  ctx: { project: string; unit: string; budget: string; plan: string },
): string {
  return template
    .replaceAll('{project}', ctx.project)
    .replaceAll('{unit}', ctx.unit)
    .replaceAll('{budget}', ctx.budget)
    .replaceAll('{plan}', ctx.plan);
}

export function formatEgp(value: number): string {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(value >= 10_000_000 ? 0 : 1)}M EGP`;
  }
  return `${Math.round(value / 1000)}K EGP`;
}

export function roundTo(value: number, step: number): number {
  return Math.round(value / step) * step;
}

function egyptMobile(): { raw: string; normalized: string } {
  const prefix = faker.helpers.arrayElement(['010', '011', '012', '015']);
  const raw = `${prefix}${faker.string.numeric(8)}`;
  return { raw, normalized: normalizePhone(raw) };
}

function personName(): { first: string; last: string; full: string } {
  const female = faker.datatype.boolean({ probability: 0.42 });
  const first = faker.helpers.arrayElement(female ? FEMALE_FIRST : MALE_FIRST);
  const father = faker.helpers.arrayElement(MALE_FIRST);
  const last = faker.helpers.arrayElement(FAMILY);
  const full = faker.datatype.boolean({ probability: 0.55 })
    ? `${first} ${father} ${last}`
    : `${first} ${last}`;
  return { first, last, full };
}

/** Daily lead-volume multiplier: growth and a weekly rhythm (Friday is off). */
function dayFactor(daysAgo: number, historyDays: number, weekday: number): number {
  // ~2.6x more leads today than at the start of the history.
  const growth = 0.55 + 0.9 * (1 - daysAgo / historyDays) ** 1.4;
  const weekly = weekday === 5 ? 0.45 : weekday === 6 ? 0.8 : weekday === 0 ? 1.15 : 1;
  return growth * weekly;
}

function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

/**
 * The workspace clock: "now" plus its working hours. Every helper returns
 * epoch milliseconds.
 */
export class DemoClock {
  constructor(
    readonly now: number,
    readonly schedule: WorkSchedule,
  ) {}

  isWorking(t: number): boolean {
    return isWorkingTime(new Date(t), this.schedule);
  }

  /**
   * `t` when it is working time, else some time in the first part of the next
   * workday (spread out, so mornings are busy without a spike at opening).
   */
  inWork(t: number): number {
    if (this.isWorking(t)) return t;
    const start = nextWorkingStart(new Date(t), this.schedule).getTime();
    const window = this.window(start + MINUTE);
    const span = window ? Math.floor((window.end - window.start) / MINUTE) : 120;
    return start + faker.number.int({ min: 3, max: Math.max(10, Math.floor(span * 0.6)) }) * MINUTE;
  }

  /** `t` + `minutes` of working time. */
  add(t: number, minutes: number): number {
    return addWorkingMinutes(new Date(t), minutes, this.schedule).getTime();
  }

  /** Working minutes between `a` and `b`. */
  between(a: number, b: number): number {
    return workingMinutesBetween(new Date(a), new Date(b), this.schedule);
  }

  /** Local midnight of the day containing `t`, shifted by `days`. */
  dayStart(t: number, days = 0): number {
    const p = getZonedParts(new Date(t), this.schedule.timeZone);
    const d = new Date(Date.UTC(p.year, p.month - 1, p.day + days));
    return zonedTimeToUtc(
      d.getUTCFullYear(),
      d.getUTCMonth() + 1,
      d.getUTCDate(),
      0,
      0,
      this.schedule.timeZone,
    ).getTime();
  }

  /** `minuteOfDay` local time on the day containing `t`, shifted by `days`. */
  at(t: number, days: number, minuteOfDay: number): number {
    const p = getZonedParts(new Date(t), this.schedule.timeZone);
    const d = new Date(Date.UTC(p.year, p.month - 1, p.day + days));
    return zonedTimeToUtc(
      d.getUTCFullYear(),
      d.getUTCMonth() + 1,
      d.getUTCDate(),
      Math.floor(minuteOfDay / 60),
      minuteOfDay % 60,
      this.schedule.timeZone,
    ).getTime();
  }

  weekday(t: number): number {
    return getZonedParts(new Date(t), this.schedule.timeZone).weekday;
  }

  isWorkingDay(t: number): boolean {
    return this.schedule.workingDays.includes(this.weekday(t));
  }

  /** Opening and closing time of the working day containing `t` (null: day off). */
  window(t: number, days = 0): { start: number; end: number } | null {
    const noon = this.at(t, days, 12 * 60);
    if (!this.isWorkingDay(noon)) return null;
    return {
      start: this.at(noon, 0, this.schedule.startMinute),
      end: this.at(noon, 0, this.schedule.endMinute),
    };
  }

  /** Working time shortly before `limit` (or late in the previous workday). */
  latestBefore(limit: number): number {
    const today = this.window(limit);
    if (today && limit > today.start + 2 * MINUTE) {
      const end = Math.min(limit, today.end);
      const room = Math.floor((end - today.start) / MINUTE) - 1;
      return end - faker.number.int({ min: 1, max: Math.max(1, Math.min(45, room)) }) * MINUTE;
    }
    for (let back = 1; back <= 14; back++) {
      const previous = this.window(limit, -back);
      if (previous) {
        return previous.end - faker.number.int({ min: 5, max: 90 }) * MINUTE;
      }
    }
    return limit - HOUR;
  }

  /** `inWork(t)`, or the latest working time before `limit` when that is later. */
  before(t: number, limit: number): number {
    const placed = this.inWork(t);
    return placed <= limit ? placed : this.latestBefore(limit);
  }
}

/** Custom field values of a lead (keys match the seeded definitions). */
function customFieldValues(project: DemoProjectProfile, unit: string): Record<string, unknown> {
  const values: Record<string, unknown> = { unit_type: unit };
  if (faker.datatype.boolean({ probability: 0.7 })) {
    values.bedrooms = faker.helpers.arrayElement(BEDROOMS[unit] ?? [3]);
  }
  if (faker.datatype.boolean({ probability: 0.45 })) {
    values.preferred_floor = faker.helpers.arrayElement(PREFERRED_FLOORS);
  }
  if (faker.datatype.boolean({ probability: 0.55 })) {
    values.delivery_year = project.delivery;
  }
  return values;
}

// ---------------------------------------------------------------------------
// Generator
// ---------------------------------------------------------------------------

export function generateDemoDataset(input: DemoDatasetInput): DemoDataset {
  const now = input.now ?? Date.now();
  const clock = new DemoClock(now, input.schedule);
  const timeZone = input.schedule.timeZone;
  const ds: DemoDataset = {
    tenantId: input.tenantId,
    clock,
    leads: [],
    activities: [],
    notes: [],
    interests: [],
    interactions: [],
    tasks: [],
    deals: [],
  };
  const usedPhones = new Set<string>();
  const assigners = [...input.managerIds, input.ownerId];

  for (const pipeline of input.pipelines) {
    const openStages = pipeline.stages.filter((s) => !s.isClosed);
    const wonStage = pipeline.stages.find((s) => s.closeType === PipelineCloseType.WON)!;
    const lostStage = pipeline.stages.find((s) => s.closeType === PipelineCloseType.LOST)!;

    // Spread the target over the history using the day factors.
    const days = Array.from({ length: pipeline.historyDays + 1 }, (_, i) => {
      const daysAgo = pipeline.historyDays - i;
      const date = clock.dayStart(now, -daysAgo);
      return {
        daysAgo,
        date,
        factor: dayFactor(daysAgo, pipeline.historyDays, clock.weekday(date + 12 * HOUR)),
      };
    });
    const factorSum = days.reduce((a, d) => a + d.factor, 0);
    const perUnit = pipeline.targetLeads / factorSum;
    const totalVolume = input.sources.reduce((a, s) => a + s.volume, 0);

    for (const day of days) {
      // Campaign bursts add leads from a specific source on top.
      const campaignExtra = input.sources.reduce((acc, s) => {
        const burst = s.campaigns?.find(
          ([from, to]) => day.daysAgo <= from && day.daysAgo >= to,
        );
        const share = s.volume / totalVolume;
        return acc + (burst ? (burst[2] - 1) * share * day.factor * perUnit : 0);
      }, 0);
      const expected = day.factor * perUnit + campaignExtra;
      const count =
        Math.floor(expected) +
        (faker.number.float({ min: 0, max: 1 }) < expected % 1 ? 1 : 0);

      for (let n = 0; n < count; n++) {
        // Leads arrive 09:00–24:00 local time, heavier in the evening (ads).
        const localHour = weightedPick(
          Array.from({ length: 15 }, (_, i) => i + 9),
          (h) => (h >= 19 && h <= 23 ? 2.2 : h >= 12 && h <= 16 ? 1.3 : 0.8),
        );
        const p = getZonedParts(new Date(day.date + 12 * HOUR), timeZone);
        let createdAt = zonedTimeToUtc(
          p.year,
          p.month,
          p.day,
          localHour,
          faker.number.int({ min: 0, max: 59 }),
          timeZone,
        ).getTime() + faker.number.int({ min: 0, max: 59 }) * 1000;
        if (createdAt > now - 10 * MINUTE) {
          createdAt = now - faker.number.int({ min: 10, max: 600 }) * MINUTE;
        }
        const ageDays = (now - createdAt) / DAY;

        const source = weightedPick(input.sources, (s) => {
          const burst = s.campaigns?.find(
            ([from, to]) => day.daysAgo <= from && day.daysAgo >= to,
          );
          return s.volume * (burst ? burst[2] : 1);
        });

        // Routing: a manager assigns within working time, so a lead that
        // arrived overnight waits for the morning (and stays unassigned until
        // then). A few fresh leads are still waiting for someone to pick them.
        const eligible = input.agents.filter(
          (a) => a.joinedDaysAgo === undefined || ageDays <= a.joinedDaysAgo,
        );
        const leftUnassigned = faker.datatype.boolean({
          probability: ageDays < 1 ? 0.12 : ageDays < 4 ? 0.05 : 0.01,
        });
        let agent: DemoAgentProfile | null =
          leftUnassigned || eligible.length === 0
            ? null
            : weightedPick(eligible, (a) => a.capacity);
        let assignedAt: number | null = null;
        if (agent) {
          // Overnight leads are distributed during the morning.
          const delay = clock.isWorking(createdAt) ? lognormal(12, 1) : lognormal(60, 0.9);
          assignedAt = clock.add(createdAt, Math.max(1, delay));
          if (assignedAt > now - 2 * MINUTE) {
            agent = null;
            assignedAt = null;
          }
        }
        // The agent's first attempt, in working minutes after assignment.
        const firstTouchAt =
          agent && assignedAt !== null
            ? clock.add(assignedAt, Math.max(2, lognormal(agent.responseMinutes, 0.8)))
            : null;
        const reached = firstTouchAt !== null && firstTouchAt < now - MINUTE;

        // Project interest and budget.
        const interestCount = weightedPick([0, 1, 1, 1, 2, 2, 3], () => 1);
        const pickedProjects: DemoProjectProfile[] = [];
        for (let k = 0; k < interestCount; k++) {
          const picked = weightedPick(input.projects, (x) =>
            pickedProjects.includes(x) ? 0 : x.popularity,
          );
          if (!pickedProjects.includes(picked)) pickedProjects.push(picked);
        }
        const mainProject = pickedProjects[0] ?? weightedPick(input.projects, (x) => x.popularity);
        const unit = faker.helpers.arrayElement(mainProject.units);
        const price = roundTo(
          faker.number.int({ min: mainProject.priceMin, max: mainProject.priceMax }),
          50_000,
        );

        // Outcome.
        const closeChance = Math.min(0.95, ageDays / 40);
        const isClosed =
          reached && ageDays > 2 && faker.number.float({ min: 0, max: 1 }) < closeChance;
        const winChance = Math.min(
          0.72,
          0.26 * source.quality * (agent?.skill ?? 0.5) * (pickedProjects.length ? 1.1 : 0.7),
        );
        const outcome: DemoLeadSummary['outcome'] = !isClosed
          ? 'OPEN'
          : faker.number.float({ min: 0, max: 1 }) < winChance && ageDays > 7
            ? 'WON'
            : 'LOST';

        // Which stages the lead walks through. A lead nobody has reached yet
        // stays in the first stage; young leads can already be qualified.
        let path: DemoStage[];
        if (outcome === 'WON') {
          path = [...openStages, wonStage];
        } else if (outcome === 'LOST') {
          const furthest = weightedPick(
            openStages.map((_, i) => i),
            (i) => [5, 4, 3, 2, 1.5][i] ?? 1,
          );
          path = [...openStages.slice(0, furthest + 1), lostStage];
        } else if (!reached) {
          path = openStages.slice(0, 1);
        } else {
          // A day-old lead can already be qualified; a few days, at proposal.
          const maxIdx = Math.min(
            openStages.length - 1,
            ageDays < 0.25 ? 0 : 1 + Math.floor(ageDays / 1.2),
          );
          const furthest = weightedPick(
            openStages.slice(0, maxIdx + 1).map((_, i) => i),
            (i) =>
              i === 0
                ? ageDays < 1 ? 1.6 : ageDays < 3 ? 0.8 : ageDays < 10 ? 0.4 : 0.15
                : 2.2 - i * 0.25,
          );
          path = openStages.slice(0, furthest + 1);
        }

        // Why a lost lead was lost — unreachable when the agent never got through.
        let lostReasonName: string | null = null;
        let lostNote: string | null = null;
        if (outcome === 'LOST') {
          if (agent && path.length <= 2 && faker.datatype.boolean({ probability: 0.35 })) {
            lostReasonName = 'Unreachable';
            lostNote = 'No answer after several calls and WhatsApps.';
          } else {
            const picked = weightedPick(LOST_REASONS, (r) => r.weight);
            lostReasonName = picked.reason;
            lostNote = faker.datatype.boolean({ probability: 0.6 }) ? picked.note : null;
          }
        }

        const leadId = faker.string.uuid();
        const person = personName();
        let phone = egyptMobile();
        while (usedPhones.has(phone.normalized)) phone = egyptMobile();
        usedPhones.add(phone.normalized);
        const secondary = faker.datatype.boolean({ probability: 0.18 }) ? egyptMobile() : null;
        const email = faker.datatype.boolean({ probability: 0.55 })
          ? `${person.first}.${person.last}${faker.number.int({ min: 1, max: 99 })}@${faker.helpers.arrayElement(EMAIL_DOMAINS)}`
              .toLowerCase()
              .replace(/[^a-z0-9.@-]/g, '')
          : null;

        const ctx = {
          project: mainProject.name,
          unit,
          budget: formatEgp(price),
          plan: faker.helpers.arrayElement(PLANS),
        };

        // ---- timeline ----
        const push = (
          eventType: LeadActivityEventType,
          at: number,
          actorUserId: string | null,
          metadata: Prisma.InputJsonValue = {},
        ) => {
          ds.activities.push({
            tenantId: input.tenantId,
            leadId,
            actorUserId,
            eventType,
            metadata,
            createdAt: new Date(Math.min(at, now - MINUTE)),
          });
        };
        const addNote = (authorId: string, content: string, at: number) => {
          const noteId = faker.string.uuid();
          const createdNoteAt = new Date(Math.min(at, now - MINUTE));
          ds.notes.push({
            id: noteId,
            tenantId: input.tenantId,
            leadId,
            authorId,
            content,
            createdAt: createdNoteAt,
          });
          push(LeadActivityEventType.NOTE_ADDED, createdNoteAt.getTime(), authorId, { noteId });
        };

        push(LeadActivityEventType.LEAD_CREATED, createdAt, null, {
          source: source.name,
        });

        const actor = agent?.userId ?? null;
        let cursor = createdAt;

        // Contact facts the lead row keeps (spec §2.3).
        let firstContactAt: number | null = null;
        let lastTouch: number | null = null;
        let attempts = 0;
        let streak = 0;
        let lastOutcome: InteractionOutcome | null = null;
        let lastOutcomeAt: number | null = null;
        let stageEnteredAt = createdAt;

        /**
         * One real touch: an Interaction + its timeline entry, closing the
         * task that was planned for it. `at` is working time before now.
         */
        const touch = (
          channel: InteractionChannel,
          result: InteractionOutcome,
          at: number,
          options: { firstCall?: boolean } = {},
        ): boolean => {
          if (!actor || at >= now - MINUTE) return false;
          const occurredAt = at;
          const interactionId = faker.string.uuid();
          ds.interactions.push({
            id: interactionId,
            tenantId: input.tenantId,
            leadId,
            userId: actor,
            channel,
            outcome: result,
            durationSeconds:
              channel === 'CALL' && !UNANSWERED.includes(result)
                ? faker.number.int({ min: 60, max: 20 * 60 })
                : channel === 'MEETING' || channel === 'SITE_VISIT'
                  ? faker.number.int({ min: 30, max: 120 }) * 60
                  : null,
            occurredAt: new Date(occurredAt),
            createdAt: new Date(occurredAt),
          });
          if (options.firstCall && assignedAt !== null) {
            // Rule R1's first-contact task, created on assignment.
            ds.tasks.push({
              id: faker.string.uuid(),
              tenantId: input.tenantId,
              leadId,
              assigneeId: actor,
              createdByUserId: null,
              type: TaskType.CALL,
              title: 'First call — new lead',
              dueAt: new Date(clock.add(assignedAt, FIRST_CONTACT_SLA_MINUTES)),
              priority: TaskPriority.URGENT,
              origin: TaskOrigin.SYSTEM,
              ruleKey: 'first_contact',
              status: TaskStatus.DONE,
              completedAt: new Date(occurredAt),
              completedInteractionId: interactionId,
              createdAt: new Date(assignedAt),
            });
          } else if (firstContactAt !== null) {
            // The next step planned at the previous touch, done now (on time
            // or a little late).
            const suggestion = lastOutcome ? NEXT_STEP_DEFAULTS[lastOutcome] : undefined;
            const plannedAt = lastTouch ?? occurredAt;
            const dueAt = Math.max(
              plannedAt + 10 * MINUTE,
              Math.min(
                clock.inWork(occurredAt - faker.number.float({ min: -0.3, max: 5 }) * HOUR),
                occurredAt + 20 * MINUTE,
              ),
            );
            ds.tasks.push({
              id: faker.string.uuid(),
              tenantId: input.tenantId,
              leadId,
              assigneeId: actor,
              createdByUserId: actor,
              type: suggestion?.type ?? TASK_TYPE_FOR_CHANNEL[channel],
              title: suggestion?.title ?? 'Follow up',
              dueAt: new Date(dueAt),
              status: TaskStatus.DONE,
              completedAt: new Date(occurredAt),
              completedInteractionId: interactionId,
              origin: TaskOrigin.SELF,
              createdAt: new Date(plannedAt),
            });
            // Not every planned step happens: weaker agents skip more of them.
            const gap = clock.between(plannedAt, occurredAt);
            const skipChance = Math.min(0.2, Math.max(0.03, 0.08 + (1.2 - (agent?.skill ?? 1)) * 0.15));
            if (gap > 90 && faker.datatype.boolean({ probability: skipChance })) {
              const skippedDue = clock.add(plannedAt, gap / 2);
              ds.tasks.push({
                id: faker.string.uuid(),
                tenantId: input.tenantId,
                leadId,
                assigneeId: actor,
                createdByUserId: actor,
                type: TaskType.WHATSAPP,
                title: 'Send WhatsApp follow-up',
                dueAt: new Date(skippedDue),
                status: TaskStatus.SKIPPED,
                skipReason: faker.helpers.arrayElement(SKIP_REASONS),
                completedAt: new Date(Math.min(skippedDue + 30 * MINUTE, occurredAt)),
                origin: TaskOrigin.SELF,
                createdAt: new Date(plannedAt),
              });
            }
          }
          push(LeadActivityEventType.INTERACTION_LOGGED, occurredAt, actor, {
            interactionId,
            channel,
            direction: 'OUTBOUND',
            outcome: result,
          });
          firstContactAt ??= occurredAt;
          attempts += 1;
          streak = UNANSWERED.includes(result) ? streak + 1 : 0;
          lastOutcome = result;
          lastOutcomeAt = occurredAt;
          lastTouch = Math.max(lastTouch ?? 0, occurredAt);
          return true;
        };

        if (agent && assignedAt !== null) {
          const assigner = faker.helpers.arrayElement(assigners);
          cursor = assignedAt;
          push(LeadActivityEventType.ASSIGNED, assignedAt, assigner, {
            assignedUserId: agent.userId,
            assignedUserName: input.userNames.get(agent.userId) ?? null,
          });

          // First touch by the agent — their speed shows in response time.
          if (reached && firstTouchAt !== null) {
            let t = firstTouchAt;
            // Often the first call goes unanswered and a retry reaches them.
            if (faker.datatype.boolean({ probability: 0.35 })) {
              touch('CALL', faker.helpers.arrayElement(UNANSWERED), t, { firstCall: true });
              t = clock.add(t, Math.max(20, lognormal(150, 0.6)));
            }
            const channel = faker.helpers.arrayElement(['CALL', 'CALL', 'WHATSAPP'] as const);
            const answered = touch(
              channel,
              faker.helpers.arrayElement(['ANSWERED_INTERESTED', 'CALLBACK_REQUESTED'] as const),
              t,
              { firstCall: attempts === 0 },
            );
            if (answered && faker.datatype.boolean({ probability: 0.6 })) {
              addNote(
                agent.userId,
                fillTemplate(faker.helpers.arrayElement(FIRST_TOUCH_NOTES[channel]), ctx),
                clock.before(t + faker.number.int({ min: 3, max: 9 }) * MINUTE, now - MINUTE),
              );
            }
            cursor = Math.max(cursor, lastTouch ?? cursor);
          }
        }

        // Project links shortly after the first touch, primary first.
        const linkedAt = Math.max(
          createdAt + 1000,
          Math.min(
            clock.before(cursor + lognormal(120, 1) * MINUTE, now - MINUTE),
            now - MINUTE - pickedProjects.length * 1000,
          ),
        );
        pickedProjects.forEach((proj, idx) => {
          const level =
            outcome === 'WON' && idx === 0
              ? InterestLevel.HOT
              : weightedPick(
                  [InterestLevel.LOW, InterestLevel.MEDIUM, InterestLevel.HIGH, InterestLevel.HOT],
                  (lvl) => {
                    const depth = path.length;
                    if (lvl === InterestLevel.HOT) return depth >= 4 ? 3 : 0.5;
                    if (lvl === InterestLevel.HIGH) return depth >= 3 ? 3 : 1;
                    if (lvl === InterestLevel.MEDIUM) return 2.5;
                    return depth <= 2 ? 2.5 : 0.8;
                  },
                );
          const at = linkedAt + idx * 1000;
          ds.interests.push({
            leadId,
            projectId: proj.id,
            interestLevel: level,
            createdAt: new Date(at),
          });
          push(LeadActivityEventType.PROJECT_LINKED, at, actor, {
            projectId: proj.id,
            projectName: proj.name,
          });
        });

        // Stage journey. Closed leads finish at closeAt; open ones stop
        // somewhere before now (and some go quiet → stale).
        const goesStale =
          outcome === 'OPEN' && reached && ageDays > 9 && faker.datatype.boolean({ probability: 0.22 });
        const closeAt =
          outcome === 'WON'
            ? createdAt + Math.min(ageDays * 0.92, faker.number.float({ min: 9, max: 62 })) * DAY
            : outcome === 'LOST'
              ? createdAt + Math.min(ageDays * 0.92, faker.number.float({ min: 1.5, max: 38 })) * DAY
              : goesStale
                ? createdAt + (ageDays - faker.number.float({ min: 8, max: Math.max(8.5, ageDays - 1) })) * DAY
                : now - faker.number.float({ min: 0, max: Math.min(5, ageDays * 0.8) }) * DAY;
        const journeyStart = Math.max(cursor, lastTouch ?? cursor);
        const journeyEnd = clock.before(
          Math.max(journeyStart + HOUR, Math.min(closeAt, now - MINUTE)),
          now - MINUTE,
        );
        const room = journeyEnd > journeyStart ? clock.between(journeyStart, journeyEnd) : 0;
        if (outcome === 'OPEN' && path.length > 1 && room < 40 * (path.length - 1)) {
          path = path.slice(0, 1);
        }
        const finalStage = path[path.length - 1];
        const transitions = path.length - 1;

        // When each transition's conversation happens (working time, in order).
        const touchTimes: number[] = [];
        for (let s = 1; s <= transitions; s++) {
          const isLast = s === transitions && path[s].isClosed;
          const planned = isLast
            ? journeyEnd - 20 * MINUTE
            : clock.add(journeyStart, (room * s) / (transitions + 1) * faker.number.float({ min: 0.85, max: 1.05 }));
          const previous = touchTimes[s - 2] ?? journeyStart;
          let at = Math.max(previous + 30 * MINUTE, planned);
          if (!clock.isWorking(at)) at = isLast ? journeyEnd - MINUTE : clock.inWork(at);
          touchTimes.push(Math.min(at, journeyEnd - MINUTE));
        }

        for (let s = 1; s <= transitions; s++) {
          const from = path[s - 1];
          const to = path[s];
          const touchAt = touchTimes[s - 1];
          const ts = to.isClosed && s === transitions ? journeyEnd : Math.min(touchAt + 15 * MINUTE, journeyEnd);
          cursor = ts;
          // The conversation that moved the lead.
          if (to.closeType === PipelineCloseType.WON) {
            touch('MEETING', 'RESERVED', touchAt);
          } else if (to.closeType === PipelineCloseType.LOST) {
            if (lostReasonName === 'Unreachable') {
              const start = Math.max(journeyStart, lastTouch ?? journeyStart);
              const span = clock.between(start, touchAt);
              for (let k = 1; k <= 4; k++) {
                touch('CALL', 'NO_ANSWER', clock.add(start, (span * k) / 5));
              }
            } else {
              touch('CALL', 'NOT_INTERESTED', touchAt);
            }
          } else {
            const options = STAGE_ENTRY_OUTCOMES[Math.min(s, STAGE_ENTRY_OUTCOMES.length - 1)];
            const [channel, result] = faker.helpers.arrayElement(options);
            touch(channel, result, touchAt);
          }
          stageEnteredAt = ts;
          push(LeadActivityEventType.STAGE_CHANGED, ts, actor ?? faker.helpers.arrayElement(assigners), {
            fromStageId: from.id,
            fromStageName: from.name,
            toStageId: to.id,
            toStageName: to.name,
            isClosedTransition: to.isClosed,
            closeType: to.closeType,
            ...(to.closeType === PipelineCloseType.LOST
              ? { lostReasonName, lostNote }
              : {}),
          });

          if (actor && !to.isClosed) {
            // A touch or two before the next move.
            const nextBoundary = touchTimes[s] ?? journeyEnd;
            const touches = faker.number.int({ min: 0, max: 2 });
            let tAt = ts;
            for (let t = 0; t < touches; t++) {
              tAt = clock.add(tAt, Math.max(30, lognormal(540, 0.7)));
              if (tAt >= nextBoundary - 20 * MINUTE || tAt >= now - MINUTE) break;
              touch(
                faker.helpers.arrayElement(['CALL', 'WHATSAPP', 'WHATSAPP'] as const),
                faker.helpers.arrayElement([
                  'NO_ANSWER',
                  'ANSWERED_NOT_NOW',
                  'ANSWERED_INTERESTED',
                  'CALLBACK_REQUESTED',
                ] as const),
                tAt,
              );
            }
            if (s >= 2 && faker.datatype.boolean({ probability: 0.55 })) {
              addNote(
                actor,
                fillTemplate(faker.helpers.arrayElement(PROGRESS_NOTES), ctx),
                clock.before(ts + 30 * MINUTE, now - MINUTE),
              );
            }
          }
        }

        if (outcome === 'WON') {
          // The sale (spec §2.5): reserved when won, contracted 1–4 weeks later.
          const dealId = faker.string.uuid();
          const soldPrice = roundTo(price * faker.number.float({ min: 0.94, max: 1 }), 10_000);
          const commissionPct = faker.helpers.arrayElement([1.5, 2, 2, 2.5, 3]);
          const commissionAmount = Math.round((soldPrice * commissionPct) / 100);
          const contractAt = clock.inWork(journeyEnd + faker.number.float({ min: 7, max: 28 }) * DAY);
          const contracted = contractAt < now - HOUR;
          ds.deals.push({
            id: dealId,
            tenantId: input.tenantId,
            leadId,
            projectId: mainProject.id,
            agentId: actor,
            unitType: unit,
            unitCode: faker.datatype.boolean({ probability: 0.6 })
              ? `${faker.string.alpha({ length: 1, casing: 'upper' })}${faker.number.int({ min: 1, max: 12 })}-${faker.number.int({ min: 101, max: 1204 })}`
              : null,
            price: new Prisma.Decimal(soldPrice),
            currency: 'EGP',
            downPaymentPct: new Prisma.Decimal(faker.helpers.arrayElement([0, 5, 10, 10, 15, 20])),
            paymentPlan: ctx.plan,
            commissionPct: new Prisma.Decimal(commissionPct),
            commissionAmount: new Prisma.Decimal(commissionAmount),
            status: contracted ? 'CONTRACTED' : 'RESERVED',
            reservedAt: new Date(journeyEnd),
            contractedAt: contracted ? new Date(contractAt) : null,
            createdByUserId: actor,
            createdAt: new Date(journeyEnd),
            updatedAt: new Date(contracted ? contractAt : journeyEnd),
          });
          const dealMeta = {
            dealId,
            price: soldPrice,
            currency: 'EGP',
            unitType: unit,
            projectName: mainProject.name,
          };
          push(LeadActivityEventType.DEAL_RESERVED, journeyEnd + MINUTE, actor, dealMeta);
          if (contracted) {
            push(LeadActivityEventType.DEAL_CONTRACTED, contractAt, actor, dealMeta);
          }
        }

        if (actor && outcome === 'WON') {
          addNote(
            actor,
            fillTemplate(faker.helpers.arrayElement(WON_NOTES), ctx),
            Math.min(journeyEnd + 20 * MINUTE, now - MINUTE),
          );
        }
        if (actor && outcome === 'LOST' && lostNote) {
          addNote(actor, `Lost — ${lostNote}`, Math.min(journeyEnd + 10 * MINUTE, now - MINUTE));
        }

        // Open, still-active leads get a recent touch; some keep not answering.
        if (actor && reached && outcome === 'OPEN' && !goesStale && ageDays > 1) {
          const recent = clock.before(
            now - faker.number.float({ min: 0.1, max: Math.min(6, ageDays) }) * DAY,
            now - 5 * MINUTE,
          );
          if (recent > (lastTouch ?? 0) + 30 * MINUTE) {
            if (faker.datatype.boolean({ probability: 0.22 })) {
              const misses = faker.number.int({ min: 1, max: 4 });
              for (let k = misses; k > 0; k--) {
                const at = clock.before(recent - (k - 1) * 20 * HOUR, now - 5 * MINUTE);
                if (at > (lastTouch ?? 0) + 30 * MINUTE) {
                  touch('CALL', faker.helpers.arrayElement(UNANSWERED), at);
                }
              }
            } else {
              const stageIdx = openStages.indexOf(finalStage);
              const [channel, result] = faker.helpers.arrayElement(
                STAGE_ENTRY_OUTCOMES[Math.max(0, Math.min(stageIdx, STAGE_ENTRY_OUTCOMES.length - 1))],
              );
              touch(channel, result === 'VISIT_DONE' ? 'OFFER_SENT' : result, recent);
            }
          }
        }

        // The next step (spec §2.2). Active leads have one; some stale leads
        // let it slip; a lead not reached yet waits for its first call (rule R1).
        const heat = computeLeadHeat({
          lastOutcome,
          lastOutcomeAt: lastOutcomeAt === null ? null : new Date(lastOutcomeAt),
          hasHotInterest: ds.interests.some(
            (i) => i.leadId === leadId && i.interestLevel === InterestLevel.HOT,
          ),
          unansweredStreak: streak,
          now: new Date(now),
        });
        let nextTaskDueAt: number | null = null;
        if (outcome === 'OPEN' && actor && assignedAt !== null) {
          if (firstContactAt === null) {
            const dueAt = clock.add(assignedAt, FIRST_CONTACT_SLA_MINUTES);
            ds.tasks.push({
              id: faker.string.uuid(),
              tenantId: input.tenantId,
              leadId,
              assigneeId: actor,
              createdByUserId: null,
              type: TaskType.CALL,
              title: 'First call — new lead',
              dueAt: new Date(dueAt),
              priority: TaskPriority.URGENT,
              origin: TaskOrigin.SYSTEM,
              ruleKey: 'first_contact',
              status: TaskStatus.OPEN,
              createdAt: new Date(assignedAt),
            });
            nextTaskDueAt = dueAt;
          } else {
            let dueAt: number | null = null;
            if (goesStale) {
              if (faker.datatype.boolean({ probability: 0.7 })) {
                dueAt = clock.inWork(
                  (lastTouch ?? createdAt) + faker.number.float({ min: 1, max: 4 }) * DAY,
                );
              }
            } else {
              const roll = faker.number.float({ min: 0, max: 1 });
              const raw =
                roll < 0.15
                  ? now - faker.number.float({ min: 0.5, max: 30 }) * HOUR
                  : roll < 0.5
                    ? now + faker.number.float({ min: 0.3, max: 7 }) * HOUR
                    : now + faker.number.float({ min: 1, max: 7 }) * DAY;
              const planned = Math.max(raw, (lastTouch ?? createdAt) + 30 * MINUTE);
              dueAt = planned > now ? clock.inWork(planned) : clock.before(planned, now - 10 * MINUTE);
            }
            if (dueAt !== null) {
              // Set inside touch(), which TypeScript's narrowing does not see.
              const outcomeSoFar = lastOutcome as InteractionOutcome | null;
              const suggestion = outcomeSoFar ? NEXT_STEP_DEFAULTS[outcomeSoFar] : undefined;
              ds.tasks.push({
                id: faker.string.uuid(),
                tenantId: input.tenantId,
                leadId,
                assigneeId: actor,
                createdByUserId: actor,
                type: suggestion?.type ?? TaskType.CALL,
                title: suggestion?.title ?? 'Follow up',
                dueAt: new Date(dueAt),
                priority: heat === 'HOT' ? TaskPriority.HIGH : TaskPriority.NORMAL,
                origin: TaskOrigin.SELF,
                status: TaskStatus.OPEN,
                createdAt: new Date(Math.min(dueAt, lastTouch ?? createdAt)),
              });
              nextTaskDueAt = dueAt;
            }
          }
        }

        const archived = outcome === 'LOST' && faker.datatype.boolean({ probability: 0.12 });
        if (archived) {
          push(
            LeadActivityEventType.STATUS_ARCHIVED,
            clock.before(journeyEnd + DAY, now - MINUTE),
            input.managerIds[0] ?? input.ownerId,
          );
        }

        const budgetSpread = faker.number.float({ min: 0.75, max: 0.92 });
        const row: DemoLeadRow = {
          id: leadId,
          tenantId: input.tenantId,
          sourceId: source.id,
          pipelineId: pipeline.pipelineId,
          pipelineStageId: finalStage.id,
          assignedUserId: actor,
          status: archived ? LeadStatus.ARCHIVED : LeadStatus.OPEN,
          fullName: person.full,
          primaryPhone: phone.raw,
          primaryPhoneNormalized: phone.normalized,
          secondaryPhone: secondary?.raw,
          secondaryPhoneNormalized: secondary?.normalized,
          email,
          budgetMin: faker.datatype.boolean({ probability: 0.8 })
            ? new Prisma.Decimal(roundTo(price * budgetSpread, 50_000))
            : null,
          budgetMax: new Prisma.Decimal(roundTo(price * faker.number.float({ min: 1, max: 1.25 }), 50_000)),
          notesSummary: faker.datatype.boolean({ probability: 0.35 })
            ? `${unit} in ${mainProject.name}, ${ctx.plan}.`
            : null,
          customFields: input.customFields
            ? (customFieldValues(mainProject, unit) as Prisma.InputJsonValue)
            : Prisma.DbNull,
          // Client profile: most leads have some of it, few have all of it.
          occupation: faker.datatype.boolean({ probability: 0.6 })
            ? faker.helpers.arrayElement(OCCUPATIONS)
            : null,
          residenceArea: faker.datatype.boolean({ probability: 0.7 })
            ? faker.helpers.arrayElement(RESIDENCE_AREAS)
            : null,
          purchasePurpose: faker.datatype.boolean({ probability: 0.65 })
            ? weightedPick(['LIVING', 'INVESTMENT', 'VACATION_HOME'] as const, (pp) =>
                pp === 'LIVING' ? 5 : pp === 'INVESTMENT' ? 3 : 1,
              )
            : null,
          paymentPreference: faker.datatype.boolean({ probability: 0.6 })
            ? weightedPick(['INSTALLMENTS', 'CASH', 'MORTGAGE', 'FLEXIBLE'] as const, (pp) =>
                pp === 'INSTALLMENTS' ? 6 : pp === 'CASH' ? 2 : 1,
              )
            : null,
          contactChannelPreference: faker.datatype.boolean({ probability: 0.55 })
            ? weightedPick(['WHATSAPP', 'CALL', 'EMAIL', 'SMS'] as const, (pp) =>
                pp === 'WHATSAPP' ? 5 : pp === 'CALL' ? 4 : 1,
              )
            : null,
          contactTimePreference: faker.datatype.boolean({ probability: 0.4 })
            ? weightedPick(['EVENING', 'AFTERNOON', 'MORNING', 'ANYTIME'] as const, (pp) =>
                pp === 'EVENING' ? 4 : pp === 'AFTERNOON' ? 2 : 1,
              )
            : null,
          lastContactedAt: lastTouch ? new Date(lastTouch) : null,
          firstContactedAt: firstContactAt === null ? null : new Date(firstContactAt),
          assignedAt: assignedAt === null ? null : new Date(assignedAt),
          stageEnteredAt: new Date(stageEnteredAt),
          closedAt: outcome === 'OPEN' ? null : new Date(journeyEnd),
          nextTaskDueAt: nextTaskDueAt === null ? null : new Date(nextTaskDueAt),
          contactAttempts: attempts,
          unansweredStreak: streak,
          heat: outcome === 'OPEN' ? heat : 'COLD',
          lostReasonId: lostReasonName ? (input.lostReasons.get(lostReasonName) ?? null) : null,
          lostNote,
          createdAt: new Date(createdAt),
          updatedAt: new Date(Math.max(createdAt, lastTouch ?? createdAt)),
        };

        ds.leads.push({
          row,
          summary: {
            id: leadId,
            fullName: person.full,
            assignedUserId: actor,
            createdAt: new Date(createdAt),
            outcome,
            closedAt: outcome === 'OPEN' ? null : new Date(journeyEnd),
            stageName: finalStage.name,
          },
          openStages,
          wonStage,
          mainProject,
          projectIds: pickedProjects.map((proj) => proj.id),
          unit,
          price,
          plan: ctx.plan,
        });
      }
    }
  }

  return ds;
}

/** Saves a generated dataset. Returns the lead summaries. */
export async function writeDemoDataset(
  prisma: PrismaClient,
  ds: DemoDataset,
): Promise<DemoLeadSummary[]> {
  const leads = ds.leads.map((lead) => lead.row);
  for (const batch of chunk(leads, 500)) await prisma.lead.createMany({ data: batch });
  for (const batch of chunk(ds.interests, 1000)) {
    await prisma.leadProjectInterest.createMany({ data: batch });
  }
  for (const batch of chunk(ds.notes, 1000)) await prisma.leadNote.createMany({ data: batch });
  for (const batch of chunk(ds.activities, 2000)) {
    await prisma.leadActivity.createMany({ data: batch });
  }
  for (const batch of chunk(ds.interactions, 2000)) {
    await prisma.interaction.createMany({ data: batch });
  }
  for (const batch of chunk(ds.tasks, 2000)) await prisma.task.createMany({ data: batch });
  for (const batch of chunk(ds.deals, 1000)) await prisma.deal.createMany({ data: batch });
  return ds.leads.map((lead) => lead.summary);
}

/** Generates and saves a dataset in one go. */
export async function seedDemoDataset(
  prisma: PrismaClient,
  input: DemoDatasetInput,
): Promise<DemoLeadSummary[]> {
  return writeDemoDataset(prisma, generateDemoDataset(input));
}
