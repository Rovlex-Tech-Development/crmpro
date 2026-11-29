import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../../common/prisma/prisma.service';
import { PasswordService } from '../../common/security/password.service';
import type { RequestSecurityMetadata } from '../auth/auth.types';
import { AdminSecurityService } from '../auth/services/admin-security.service';
import { AdminSessionService } from '../auth/services/admin-session.service';
import { AdminsService } from './admins.service';
import { AdminsAuditService } from './services/admins-audit.service';

const metadata: RequestSecurityMetadata = {
  ipAddress: null,
  userAgent: null,
  fingerprint: null,
  deviceName: null,
  country: null,
  city: null,
};

const adminRow = (
  id: string,
  roleName: string,
  roleId = `role-${roleName}`,
) => ({
  id,
  email: `${id}@nomow.test`,
  fullName: id,
  isActive: true,
  roleId,
  role: { id: roleId, name: roleName },
});

describe('AdminsService super admin protection', () => {
  let service: AdminsService;
  let prisma: {
    platformAdmin: {
      findFirst: jest.Mock;
      count: jest.Mock;
      update: jest.Mock;
    };
    adminRole: { findUnique: jest.Mock };
  };
  const admins = new Map<string, ReturnType<typeof adminRow>>();

  beforeEach(async () => {
    admins.clear();
    admins.set('super-1', adminRow('super-1', 'SUPER_ADMIN'));
    admins.set('support-1', adminRow('support-1', 'SUPPORT'));
    admins.set('manager-1', adminRow('manager-1', 'ADMIN_MANAGER'));

    prisma = {
      platformAdmin: {
        findFirst: jest.fn(({ where }: { where: { id: string } }) =>
          Promise.resolve(admins.get(where.id) ?? null),
        ),
        count: jest.fn().mockResolvedValue(0),
        update: jest.fn(),
      },
      adminRole: {
        findUnique: jest.fn(({ where }: { where: { id: string } }) =>
          Promise.resolve({
            id: where.id,
            name: where.id.replace('role-', ''),
          }),
        ),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminsService,
        { provide: PrismaService, useValue: prisma },
        { provide: PasswordService, useValue: { hash: jest.fn() } },
        { provide: AdminSessionService, useValue: {} },
        { provide: AdminSecurityService, useValue: {} },
        { provide: AdminsAuditService, useValue: {} },
      ],
    }).compile();

    service = module.get(AdminsService);
  });

  it('refuses changing your own role', async () => {
    await expect(
      service.updateAdmin(
        'manager-1',
        { roleId: 'role-SUPER_ADMIN' },
        'manager-1',
        metadata,
      ),
    ).rejects.toThrow('You cannot change your own role');
  });

  it('refuses a non-super admin granting the super admin role', async () => {
    await expect(
      service.updateAdmin(
        'support-1',
        { roleId: 'role-SUPER_ADMIN' },
        'manager-1',
        metadata,
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.platformAdmin.update).not.toHaveBeenCalled();
  });

  it('refuses a non-super admin resetting a super admin password', async () => {
    await expect(
      service.resetPassword(
        'super-1',
        { newPassword: 'N3w-password!' },
        'manager-1',
        metadata,
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('refuses demoting the last active super admin', async () => {
    admins.set('super-2', adminRow('super-2', 'SUPER_ADMIN'));

    await expect(
      service.updateAdmin(
        'super-1',
        { roleId: 'role-SUPPORT' },
        'super-2',
        metadata,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.platformAdmin.update).not.toHaveBeenCalled();
  });
});
