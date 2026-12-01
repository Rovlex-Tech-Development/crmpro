import {
  leadAttentionBuckets,
  planLeadAttentionPage,
} from './lead-attention-sort.util';

describe('leadAttentionBuckets', () => {
  const now = new Date('2026-12-01T10:00:00Z');
  const todayEnd = new Date('2026-12-01T22:00:00Z');

  it('orders overdue, due today, no next step, later, then the rest', () => {
    const buckets = leadAttentionBuckets(now, todayEnd);

    expect(buckets.map((bucket) => bucket.where)).toEqual([
      { nextTaskDueAt: { lt: now } },
      { nextTaskDueAt: { gte: now, lt: todayEnd } },
      expect.objectContaining({ nextTaskDueAt: null, status: 'OPEN' }),
      { nextTaskDueAt: { gte: todayEnd } },
      expect.objectContaining({
        nextTaskDueAt: null,
        NOT: expect.objectContaining({ status: 'OPEN' }),
      }),
    ]);
  });

  it('puts the most overdue first and breaks ties by id', () => {
    const [overdue] = leadAttentionBuckets(now, todayEnd);

    expect(overdue.orderBy).toEqual([{ nextTaskDueAt: 'asc' }, { id: 'asc' }]);
  });
});

describe('planLeadAttentionPage', () => {
  it('reads the first page from the first buckets', () => {
    expect(planLeadAttentionPage([3, 4, 10, 0, 2], 0, 5)).toEqual([
      { bucket: 0, skip: 0, take: 3 },
      { bucket: 1, skip: 0, take: 2 },
    ]);
  });

  it('skips whole buckets before the page and splits the one it starts in', () => {
    expect(planLeadAttentionPage([3, 4, 10, 0, 2], 5, 5)).toEqual([
      { bucket: 1, skip: 2, take: 2 },
      { bucket: 2, skip: 0, take: 3 },
    ]);
  });

  it('leaves out empty buckets and stops at the end of the data', () => {
    expect(planLeadAttentionPage([3, 4, 10, 0, 2], 15, 25)).toEqual([
      { bucket: 2, skip: 8, take: 2 },
      { bucket: 4, skip: 0, take: 2 },
    ]);
  });

  it('returns nothing for a page past the end', () => {
    expect(planLeadAttentionPage([1, 1], 10, 5)).toEqual([]);
  });
});
