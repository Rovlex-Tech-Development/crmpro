import { Test, TestingModule } from '@nestjs/testing';
import { ExportFormat } from '@crmpro/database';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { TenantAccessService } from '../../../common/tenant-access/tenant-access.service';
import { FilesService } from '../../files/files.service';
import { DomainEventBus } from '../../../common/events/domain-event-bus.service';
import { NotificationTriggerService } from '../../notifications/notification-trigger.service';
import { QueueService } from '../../jobs/queues/queue.service';
import { AuditWriterService } from '../../audit/audit-writer.service';
import { CsvExportService } from './csv-export.service';
import { ExportJobsService } from './export-jobs.service';
import { LeadExportService } from './lead-export.service';
import { XlsxExportService } from './xlsx-export.service';

describe('ExportJobsService row cap', () => {
  it('refuses an export larger than the cap before creating a job', async () => {
    const create = jest.fn();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ExportJobsService,
        {
          provide: PrismaService,
          useValue: {
            exportJob: { findFirst: jest.fn().mockResolvedValue(null), create },
          },
        },
        {
          provide: LeadExportService,
          useValue: {
            assertSupportedFormat: jest.fn(),
            countLeadsForExport: jest.fn().mockResolvedValue(50_001),
          },
        },
        { provide: FilesService, useValue: {} },
        { provide: CsvExportService, useValue: {} },
        { provide: XlsxExportService, useValue: {} },
        { provide: QueueService, useValue: {} },
        { provide: DomainEventBus, useValue: {} },
        { provide: NotificationTriggerService, useValue: {} },
        { provide: TenantAccessService, useValue: {} },
        { provide: AuditWriterService, useValue: {} },
      ],
    }).compile();
    const service = module.get(ExportJobsService);

    await expect(
      service.createLeadExportJob(
        'tenant-1',
        'user-1',
        { format: ExportFormat.CSV },
        { kind: 'all', actorUserId: 'user-1' },
      ),
    ).rejects.toThrow(/up to 50,000 leads; these filters match 50,001/);
    expect(create).not.toHaveBeenCalled();
  });
});
