import { ForbiddenException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import type { LeadScope } from '../../../common/auth';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { LeadAccessService } from './lead-access.service';
import { LeadActivityService } from './lead-activity.service';
import { LeadNotesService } from './lead-notes.service';

describe('LeadNotesService note authorship', () => {
  let service: LeadNotesService;
  let prisma: { leadNote: { findFirst: jest.Mock }; $transaction: jest.Mock };

  const agentScope: LeadScope = { kind: 'own', actorUserId: 'agent-1' };
  const teamScope: LeadScope = {
    kind: 'team',
    actorUserId: 'leader-1',
    userIds: ['leader-1', 'agent-1'],
  };

  beforeEach(async () => {
    prisma = {
      leadNote: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'note-1',
          leadId: 'lead-1',
          content: 'Called, no answer',
          authorId: 'agent-2',
        }),
      },
      $transaction: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LeadNotesService,
        { provide: PrismaService, useValue: prisma },
        { provide: LeadAccessService, useValue: {} },
        { provide: LeadActivityService, useValue: {} },
      ],
    }).compile();

    service = module.get(LeadNotesService);
  });

  it("refuses an agent deleting another agent's note", async () => {
    await expect(
      service.deleteNote('note-1', 'tenant-1', 'agent-1', agentScope),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it("refuses an agent editing another agent's note", async () => {
    await expect(
      service.updateNote(
        'note-1',
        'tenant-1',
        'agent-1',
        { content: 'Rewritten' },
        agentScope,
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('lets a team leader remove a note on a lead they can see', async () => {
    prisma.$transaction.mockResolvedValue(undefined);

    await expect(
      service.deleteNote('note-1', 'tenant-1', 'leader-1', teamScope),
    ).resolves.toEqual({ id: 'note-1' });
  });
});
