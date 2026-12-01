import type { Prisma } from '@crmpro/database';
import { OPEN_LEAD_WHERE } from './lead-filter-where.util';

/**
 * The "attention" sort of the leads list: what needs the team first.
 *
 * Prisma can't order by a computed rank, so the list is split into disjoint
 * buckets, each with its own order, and a page is read across them in turn:
 *
 * 1. overdue next step (most overdue first)
 * 2. next step due later today
 * 3. open lead with no next step (newest first)
 * 4. next step on a later day (soonest first)
 * 5. everything else: closed or archived leads without a next step
 */

export const LEAD_ATTENTION_SORT = 'attention';

export interface LeadAttentionBucket {
  where: Prisma.LeadWhereInput;
  orderBy: Prisma.LeadOrderByWithRelationInput[];
}

/** `todayEnd` is the end of the tenant's local day. */
export function leadAttentionBuckets(
  now: Date,
  todayEnd: Date,
): LeadAttentionBucket[] {
  const dueAsc: Prisma.LeadOrderByWithRelationInput[] = [
    { nextTaskDueAt: 'asc' },
    { id: 'asc' },
  ];
  return [
    { where: { nextTaskDueAt: { lt: now } }, orderBy: dueAsc },
    {
      where: { nextTaskDueAt: { gte: now, lt: todayEnd } },
      orderBy: dueAsc,
    },
    {
      where: { ...OPEN_LEAD_WHERE, nextTaskDueAt: null },
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
    },
    { where: { nextTaskDueAt: { gte: todayEnd } }, orderBy: dueAsc },
    {
      where: { nextTaskDueAt: null, NOT: OPEN_LEAD_WHERE },
      orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }],
    },
  ];
}

export interface LeadAttentionSlice {
  bucket: number;
  skip: number;
  take: number;
}

/**
 * Which part of each bucket one page needs, given the bucket sizes and the
 * page's overall `skip` / `take`. Empty buckets and buckets before the page
 * are left out.
 */
export function planLeadAttentionPage(
  bucketCounts: number[],
  skip: number,
  take: number,
): LeadAttentionSlice[] {
  const slices: LeadAttentionSlice[] = [];
  let toSkip = skip;
  let toTake = take;

  for (const [bucket, count] of bucketCounts.entries()) {
    if (toTake <= 0) break;
    if (toSkip >= count) {
      toSkip -= count;
      continue;
    }
    const sliceTake = Math.min(toTake, count - toSkip);
    slices.push({ bucket, skip: toSkip, take: sliceTake });
    toTake -= sliceTake;
    toSkip = 0;
  }

  return slices;
}

/**
 * One order for "attention" where buckets can't be used (exports): due date
 * first (overdue, today, later), then leads with no next step.
 */
export const LEAD_ATTENTION_FLAT_ORDER: Prisma.LeadOrderByWithRelationInput[] =
  [
    { nextTaskDueAt: { sort: 'asc', nulls: 'last' } },
    { createdAt: 'desc' },
    { id: 'asc' },
  ];
