import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import type { LeadScope } from '../../common/auth';
import { DomainEventBus } from '../../common/events/domain-event-bus.service';
import { PrismaService } from '../../common/prisma/prisma.service';
import { QuotaService } from '../../common/quota/quota.service';
import { CustomFieldsService } from '../custom-fields/custom-fields.service';
import { TaskLifecycleService } from '../workflow/common/task-lifecycle.service';
import { LeadsService } from './leads.service';
import { CreateLeadDto } from './dto/create-lead.dto';
import { LeadActivityService } from './services/lead-activity.service';

describe('LeadsService.createLead assignment', () => {
  let service: LeadsService;
  let prisma: { user: { findFirst: jest.Mock } };

  const dto = (assignedUserId?: string): CreateLeadDto => ({
    fullName: 'Jane Doe',
    primaryPhone: '01001112233',
    pipelineId: 'p-1',
    pipelineStageId: 'stage-1',
    assignedUserId,
  });

  const agentScope: LeadScope = { kind: 'own', actorUserId: 'agent-1' };
  const teamScope: LeadScope = {
    kind: 'team',
    actorUserId: 'leader-1',
    userIds: ['leader-1', 'agent-1'],
  };

  beforeEach(async () => {
    prisma = { user: { findFirst: jest.fn() } };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LeadsService,
        {
          provide: PrismaService,
          useValue: {
            ...prisma,
            pipelineStage: {
              findFirst: jest
                .fn()
                .mockResolvedValue({ id: 'stage-1', isClosed: false }),
            },
            pipeline: {
              findFirst: jest.fn().mockResolvedValue({ id: 'p-1' }),
            },
          },
        },
        { provide: CustomFieldsService, useValue: {} },
        { provide: LeadActivityService, useValue: {} },
        { provide: DomainEventBus, useValue: {} },
        { provide: TaskLifecycleService, useValue: {} },
        { provide: QuotaService, useValue: {} },
      ],
    }).compile();

    service = module.get(LeadsService);
  });

  it('refuses an assignee other than the creator without lead.assign', async () => {
    await expect(
      service.createLead('tenant-1', 'agent-1', dto('agent-2'), agentScope, {
        canAssign: false,
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.user.findFirst).not.toHaveBeenCalled();
  });

  it('refuses an assignee outside a team leader scope', async () => {
    await expect(
      service.createLead('tenant-1', 'leader-1', dto('agent-9'), teamScope, {
        canAssign: true,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.user.findFirst).not.toHaveBeenCalled();
  });

  it('lets an agent assign a new lead to themselves', async () => {
    // Stops right after the assignee lookup: enough to show the check passed.
    prisma.user.findFirst.mockResolvedValue(null);

    await expect(
      service.createLead('tenant-1', 'agent-1', dto('agent-1'), agentScope, {
        canAssign: false,
      }),
    ).rejects.toThrow('Assigned user not found');
    expect(prisma.user.findFirst).toHaveBeenCalled();
  });
});
