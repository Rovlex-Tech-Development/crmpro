import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { type LeadScope, LeadScopeService } from '../../../common/auth';

export interface AssignableUser {
  id: string;
  name: string;
}

/**
 * The people an actor works with on leads: everyone for a tenant-wide lead
 * scope, otherwise the actor's team(s). Only ids and names, so roles without
 * `user.read` (agents) can still show owner names and filter by owner.
 */
@Injectable()
export class AssignableUsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly leadScopeService: LeadScopeService,
  ) {}

  async list(tenantId: string, scope: LeadScope): Promise<AssignableUser[]> {
    const userIds = await this.teamUserIds(tenantId, scope);

    return this.prisma.user.findMany({
      where: {
        tenantId,
        isActive: true,
        deletedAt: null,
        ...(userIds ? { id: { in: userIds } } : {}),
      },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    });
  }

  /** Null means every user in the tenant. */
  private async teamUserIds(
    tenantId: string,
    scope: LeadScope,
  ): Promise<string[] | null> {
    switch (scope.kind) {
      case 'all':
        return null;
      case 'team':
        return scope.userIds;
      case 'own':
        return this.leadScopeService.resolveTeamUserIds(
          tenantId,
          scope.actorUserId,
        );
    }
  }
}
