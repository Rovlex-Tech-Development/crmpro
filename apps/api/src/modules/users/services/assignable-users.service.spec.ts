import type { LeadScope, LeadScopeService } from '../../../common/auth';
import type { PrismaService } from '../../../common/prisma/prisma.service';
import { AssignableUsersService } from './assignable-users.service';

describe('AssignableUsersService', () => {
  let prisma: { user: { findMany: jest.Mock } };
  let leadScope: { resolveTeamUserIds: jest.Mock };
  let service: AssignableUsersService;

  beforeEach(() => {
    prisma = {
      user: {
        findMany: jest
          .fn()
          .mockResolvedValue([{ id: 'user-1', name: 'Mona Adel' }]),
      },
    };
    leadScope = {
      resolveTeamUserIds: jest.fn().mockResolvedValue(['agent-1', 'agent-2']),
    };
    service = new AssignableUsersService(
      prisma as unknown as PrismaService,
      leadScope as unknown as LeadScopeService,
    );
  });

  const whereOf = () =>
    (prisma.user.findMany.mock.calls[0][0] as { where: unknown }).where;

  it('lists every active user of the tenant for a tenant-wide scope', async () => {
    const scope: LeadScope = { kind: 'all', actorUserId: 'manager-1' };

    const users = await service.list('tenant-1', scope);

    expect(users).toEqual([{ id: 'user-1', name: 'Mona Adel' }]);
    expect(whereOf()).toEqual({
      tenantId: 'tenant-1',
      isActive: true,
      deletedAt: null,
    });
    expect(prisma.user.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ select: { id: true, name: true } }),
    );
  });

  it('limits a team scope to the team', async () => {
    const scope: LeadScope = {
      kind: 'team',
      actorUserId: 'leader-1',
      userIds: ['leader-1', 'agent-1'],
    };

    await service.list('tenant-1', scope);

    expect(whereOf()).toMatchObject({
      tenantId: 'tenant-1',
      id: { in: ['leader-1', 'agent-1'] },
    });
    expect(leadScope.resolveTeamUserIds).not.toHaveBeenCalled();
  });

  it("gives an agent (own scope) their team's names", async () => {
    const scope: LeadScope = { kind: 'own', actorUserId: 'agent-1' };

    await service.list('tenant-1', scope);

    expect(leadScope.resolveTeamUserIds).toHaveBeenCalledWith(
      'tenant-1',
      'agent-1',
    );
    expect(whereOf()).toMatchObject({
      tenantId: 'tenant-1',
      id: { in: ['agent-1', 'agent-2'] },
    });
  });
});
