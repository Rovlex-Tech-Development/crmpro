import type { LeadScope } from '../../../common/auth';
import type { PrismaService } from '../../../common/prisma/prisma.service';
import type { LeadAccessService } from './lead-access.service';
import { LeadTimelineService } from './lead-timeline.service';

const SCOPE: LeadScope = { kind: 'all', actorUserId: 'manager-1' };
const ACTOR = {
  id: 'user-1',
  name: 'Yasmin Tarek',
  email: 'yasmin@agency.test',
};

function activity(
  id: string,
  eventType: string,
  metadata: Record<string, unknown> | null,
) {
  return { id, eventType, metadata, createdAt: new Date(), actor: ACTOR };
}

describe('LeadTimelineService', () => {
  let prisma: {
    $transaction: jest.Mock;
    leadActivity: { findMany: jest.Mock; count: jest.Mock };
    project: { findMany: jest.Mock };
  };
  let service: LeadTimelineService;

  beforeEach(() => {
    prisma = {
      $transaction: jest.fn((queries: Promise<unknown>[]) =>
        Promise.all(queries),
      ),
      leadActivity: { findMany: jest.fn(), count: jest.fn() },
      project: { findMany: jest.fn().mockResolvedValue([]) },
    };
    const access = {
      getLeadOrThrow: jest.fn().mockResolvedValue({ id: 'lead-1' }),
    };
    service = new LeadTimelineService(
      prisma as unknown as PrismaService,
      access as unknown as LeadAccessService,
    );
  });

  it('returns the actor name with each activity', async () => {
    prisma.leadActivity.findMany.mockResolvedValue([
      activity('a1', 'NOTE_ADDED', {}),
    ]);
    prisma.leadActivity.count.mockResolvedValue(1);

    const result = await service.getLeadActivities(
      'lead-1',
      'tenant-1',
      { page: 1, limit: 20 },
      SCOPE,
    );

    expect(result.items[0].actor).toEqual(ACTOR);
    expect(prisma.leadActivity.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        select: expect.objectContaining({
          actor: { select: { id: true, name: true, email: true } },
        }),
      }),
    );
  });

  it('adds the project name to project interest events, within the tenant', async () => {
    prisma.leadActivity.findMany.mockResolvedValue([
      activity('a1', 'PROJECT_LINKED', { projectId: 'project-1' }),
      activity('a2', 'PROJECT_UNLINKED', { projectId: 'project-2' }),
      activity('a3', 'PROJECT_LINKED', {
        projectId: 'project-1',
        projectName: 'Stored name',
      }),
      activity('a4', 'STAGE_CHANGED', { projectId: 'project-3' }),
    ]);
    prisma.leadActivity.count.mockResolvedValue(4);
    prisma.project.findMany.mockResolvedValue([
      { id: 'project-1', name: 'Uptown Cairo' },
    ]);

    const result = await service.getLeadActivities(
      'lead-1',
      'tenant-1',
      { page: 1, limit: 20 },
      SCOPE,
    );

    expect(prisma.project.findMany).toHaveBeenCalledWith({
      where: { tenantId: 'tenant-1', id: { in: ['project-1', 'project-2'] } },
      select: { id: true, name: true },
    });
    expect(result.items.map((item) => item.metadata)).toEqual([
      { projectId: 'project-1', projectName: 'Uptown Cairo' },
      // Unknown (other tenant or removed) projects stay as they are.
      { projectId: 'project-2' },
      { projectId: 'project-1', projectName: 'Stored name' },
      { projectId: 'project-3' },
    ]);
  });

  it('skips the project lookup when no event needs it', async () => {
    prisma.leadActivity.findMany.mockResolvedValue([
      activity('a1', 'LEAD_CREATED', null),
    ]);
    prisma.leadActivity.count.mockResolvedValue(1);

    await service.getLeadActivities(
      'lead-1',
      'tenant-1',
      { page: 1, limit: 20 },
      SCOPE,
    );

    expect(prisma.project.findMany).not.toHaveBeenCalled();
  });
});
