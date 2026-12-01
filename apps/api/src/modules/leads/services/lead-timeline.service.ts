import { Injectable } from '@nestjs/common';
import { LeadActivityEventType, Prisma } from '@crmpro/database';
import {
  buildPaginatedResponse,
  getPaginationParams,
  PaginatedResponse,
} from '@crmpro/nest-common';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { GetLeadActivitiesQueryDto } from '../dto/get-lead-activities-query.dto';
import { LeadTimelineActivityResponse } from '../types/lead.types';
import { LeadAccessService } from './lead-access.service';
import { type LeadScope } from '../../../common/auth';

const timelineActivitySelect = {
  id: true,
  eventType: true,
  metadata: true,
  createdAt: true,
  actor: {
    select: {
      id: true,
      name: true,
      email: true,
    },
  },
} satisfies Prisma.LeadActivitySelect;

/** Events whose metadata names a project by id only (older rows, the seed). */
const PROJECT_EVENTS = new Set<string>([
  LeadActivityEventType.PROJECT_LINKED,
  LeadActivityEventType.PROJECT_UNLINKED,
]);

type TimelineActivityRecord = Prisma.LeadActivityGetPayload<{
  select: typeof timelineActivitySelect;
}>;

@Injectable()
export class LeadTimelineService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly leadAccessService: LeadAccessService,
  ) {}

  async getLeadActivities(
    leadId: string,
    tenantId: string,
    query: GetLeadActivitiesQueryDto,
    scope: LeadScope,
  ): Promise<PaginatedResponse<LeadTimelineActivityResponse>> {
    await this.leadAccessService.getLeadOrThrow(leadId, tenantId, scope);

    const { page, limit, skip, take } = getPaginationParams(query);
    const where: Prisma.LeadActivityWhereInput = {
      leadId,
      tenantId,
    };

    const [activities, totalItems] = await this.prisma.$transaction([
      this.prisma.leadActivity.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        select: timelineActivitySelect,
        skip,
        take,
      }),
      this.prisma.leadActivity.count({ where }),
    ]);

    const projectNames = await this.loadProjectNames(tenantId, activities);

    return buildPaginatedResponse(
      activities.map((activity) =>
        this.toTimelineActivity(activity, projectNames),
      ),
      page,
      limit,
      totalItems,
    );
  }

  /** Names of the projects that project events on this page refer to. */
  private async loadProjectNames(
    tenantId: string,
    activities: TimelineActivityRecord[],
  ): Promise<Map<string, string>> {
    const projectIds = new Set<string>();
    for (const activity of activities) {
      const projectId = this.metadataProjectId(activity);
      if (projectId) projectIds.add(projectId);
    }
    if (projectIds.size === 0) return new Map();

    const projects = await this.prisma.project.findMany({
      where: { tenantId, id: { in: [...projectIds] } },
      select: { id: true, name: true },
    });
    return new Map(projects.map((project) => [project.id, project.name]));
  }

  private metadataProjectId(activity: TimelineActivityRecord): string | null {
    if (!PROJECT_EVENTS.has(activity.eventType)) return null;
    const metadata = activity.metadata;
    if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) {
      return null;
    }
    const projectId = (metadata as Record<string, unknown>).projectId;
    return typeof projectId === 'string' ? projectId : null;
  }

  private toTimelineActivity(
    activity: TimelineActivityRecord,
    projectNames: Map<string, string>,
  ): LeadTimelineActivityResponse {
    const projectId = this.metadataProjectId(activity);
    const projectName = projectId ? projectNames.get(projectId) : undefined;
    const metadata =
      projectName && !(activity.metadata as Record<string, unknown>).projectName
        ? { ...(activity.metadata as Record<string, unknown>), projectName }
        : activity.metadata;

    return {
      id: activity.id,
      eventType: activity.eventType,
      metadata,
      actor: activity.actor,
      createdAt: activity.createdAt,
    };
  }
}
