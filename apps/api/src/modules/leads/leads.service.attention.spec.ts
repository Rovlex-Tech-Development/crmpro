import { Test, TestingModule } from '@nestjs/testing';
import type { LeadScope } from '../../common/auth';
import { DomainEventBus } from '../../common/events/domain-event-bus.service';
import { PrismaService } from '../../common/prisma/prisma.service';
import { QuotaService } from '../../common/quota/quota.service';
import { SortOrder } from '../../common/query';
import { CustomFieldsService } from '../custom-fields/custom-fields.service';
import { TaskLifecycleService } from '../workflow/common/task-lifecycle.service';
import { LeadsService } from './leads.service';
import { LeadActivityService } from './services/lead-activity.service';
import { LEAD_ATTENTION_FLAT_ORDER } from './utils/lead-attention-sort.util';

const OWN_SCOPE: LeadScope = { kind: 'own', actorUserId: 'agent-1' };

describe('LeadsService attention sort and quick counts', () => {
  let service: LeadsService;
  let prisma: {
    $transaction: jest.Mock;
    lead: { count: jest.Mock; findMany: jest.Mock };
    tenantSettings: { findUnique: jest.Mock };
    pipelineStage: { findMany: jest.Mock };
  };

  beforeEach(async () => {
    prisma = {
      $transaction: jest.fn((queries: Promise<unknown>[]) =>
        Promise.all(queries),
      ),
      lead: { count: jest.fn(), findMany: jest.fn().mockResolvedValue([]) },
      tenantSettings: {
        findUnique: jest.fn().mockResolvedValue({ timezone: 'Africa/Cairo' }),
      },
      pipelineStage: { findMany: jest.fn().mockResolvedValue([]) },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LeadsService,
        { provide: PrismaService, useValue: prisma },
        { provide: CustomFieldsService, useValue: {} },
        { provide: LeadActivityService, useValue: {} },
        { provide: DomainEventBus, useValue: { publish: jest.fn() } },
        { provide: TaskLifecycleService, useValue: {} },
        { provide: QuotaService, useValue: {} },
      ],
    }).compile();

    service = module.get(LeadsService);
  });

  it('pages across the attention buckets and totals them', async () => {
    // overdue 2, today 0, no next step 3, later 5, rest 1
    prisma.lead.count
      .mockResolvedValueOnce(2)
      .mockResolvedValueOnce(0)
      .mockResolvedValueOnce(3)
      .mockResolvedValueOnce(5)
      .mockResolvedValueOnce(1);

    const result = await service.listLeads(
      'tenant-1',
      { sortBy: 'attention', page: 1, limit: 4 },
      OWN_SCOPE,
    );

    expect(result.pagination.totalItems).toBe(11);
    expect(prisma.lead.findMany).toHaveBeenCalledTimes(2);
    const [overdue, noNextStep] = prisma.lead.findMany.mock.calls.map(
      ([args]) =>
        args as { where: { AND: unknown[] }; skip: number; take: number },
    );
    expect(overdue).toMatchObject({ skip: 0, take: 2 });
    expect(overdue.where.AND[1]).toEqual({
      nextTaskDueAt: { lt: expect.any(Date) },
    });
    expect(noNextStep).toMatchObject({ skip: 0, take: 2 });
    expect(noNextStep.where.AND[1]).toMatchObject({ nextTaskDueAt: null });
  });

  it('keeps tenant and scope filters on every bucket query', async () => {
    prisma.lead.count.mockResolvedValue(1);

    await service.listLeads(
      'tenant-1',
      { sortBy: 'attention', page: 1, limit: 25 },
      OWN_SCOPE,
    );

    for (const [args] of [
      ...prisma.lead.count.mock.calls,
      ...prisma.lead.findMany.mock.calls,
    ]) {
      const base = (args as { where: { AND: unknown[] } }).where.AND[0] as {
        AND: Array<Record<string, unknown>>;
      };
      expect(base.AND[0]).toMatchObject({ tenantId: 'tenant-1' });
      expect(base.AND[1]).toEqual({
        OR: [{ assignedUserId: { in: ['agent-1'] } }, { assignedUserId: null }],
      });
    }
  });

  it('keeps the plain sort fields working', async () => {
    prisma.lead.count.mockResolvedValue(0);

    await service.listLeads(
      'tenant-1',
      { sortBy: 'fullName', sortOrder: SortOrder.ASC, page: 1, limit: 25 },
      OWN_SCOPE,
    );

    expect(prisma.lead.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ orderBy: [{ fullName: 'asc' }] }),
    );
  });

  it('gives exports one flat order for attention', () => {
    expect(service.buildLeadsOrderBy('attention')).toBe(
      LEAD_ATTENTION_FLAT_ORDER,
    );
  });

  it('counts each quick view among open leads in scope', async () => {
    prisma.lead.count
      .mockResolvedValueOnce(7)
      .mockResolvedValueOnce(4)
      .mockResolvedValueOnce(23)
      .mockResolvedValueOnce(5)
      .mockResolvedValueOnce(9)
      .mockResolvedValueOnce(2)
      .mockResolvedValueOnce(0);

    const counts = await service.getQuickCounts('tenant-1', OWN_SCOPE);

    expect(counts).toEqual({
      unassigned: 7,
      noNextStep: 4,
      overdue: 23,
      neverContacted: 5,
      hot: 9,
      stale: 2,
      stuck: 0,
    });
    for (const [args] of prisma.lead.count.mock.calls) {
      const [filters, scope] = (args as { where: { AND: unknown[] } }).where
        .AND as Array<Record<string, unknown>>;
      expect(filters).toMatchObject({ tenantId: 'tenant-1', deletedAt: null });
      expect(scope).toEqual({
        OR: [{ assignedUserId: { in: ['agent-1'] } }, { assignedUserId: null }],
      });
    }
  });
});
