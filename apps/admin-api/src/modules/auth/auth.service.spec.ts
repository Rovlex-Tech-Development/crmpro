import { UnauthorizedException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { TokenService } from './token.service';
import { PasswordService } from '../../common/security/password.service';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AdminSessionService } from './services/admin-session.service';
import { AdminSecurityService } from './services/admin-security.service';
import { AuthAuditService } from './services/auth-audit.service';

describe('AuthService', () => {
  let service: AuthService;

  const metadata = {
    ipAddress: '127.0.0.1',
    userAgent: 'jest',
    fingerprint: 'fp-test',
    deviceName: null,
    country: null,
    city: null,
  };

  const admin = {
    id: '99999999-9999-4999-8999-999999999901',
    email: 'admin@crmpro.local',
    passwordHash: 'hash',
    fullName: 'System Administrator',
    roleId: '88888888-8888-4888-8888-888888888801',
    isActive: true,
    lastLoginAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const session = {
    id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    adminId: admin.id,
    hashedRefreshToken: 'stored-hash',
    ipAddress: null,
    userAgent: null,
    deviceFingerprint: null,
    deviceName: null,
    country: null,
    city: null,
    expiresAt: new Date(Date.now() + 86_400_000),
    revokedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const prisma = {
    platformAdmin: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
    },
    adminSession: {
      create: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  const passwordService = {
    verify: jest.fn(),
    verifyNothing: jest.fn().mockResolvedValue(false),
  };

  const tokenService = {
    generateRawRefreshSecret: jest.fn().mockReturnValue('raw-secret'),
    hashRefreshToken: jest.fn().mockResolvedValue('hashed-secret'),
    verifyRefreshToken: jest.fn(),
    formatRefreshToken: jest.fn().mockReturnValue('session.raw-secret'),
    generateAccessToken: jest.fn().mockReturnValue('access-token'),
    getRefreshTokenExpiresAt: jest
      .fn()
      .mockReturnValue(new Date(Date.now() + 86_400_000)),
    parseRefreshToken: jest.fn(),
  };

  const adminSessionService = {
    findById: jest.fn(),
  };

  const adminSecurityService = {
    logLoginFailed: jest.fn(),
    logLoginSuccess: jest.fn(),
    logTokenReuse: jest.fn(),
    logTokenRefresh: jest.fn(),
    logSessionRevoked: jest.fn(),
  };

  const authAuditService = {
    logLogin: jest.fn(),
    logLogout: jest.fn(),
    logLogoutAll: jest.fn(),
    logSessionRevoked: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    prisma.$transaction.mockImplementation(
      async (callback: (tx: unknown) => unknown) =>
        callback({
          adminSession: { create: jest.fn().mockResolvedValue(session) },
          platformAdmin: { update: jest.fn() },
          adminSession_updateMany: jest.fn(),
        }),
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: PasswordService, useValue: passwordService },
        { provide: TokenService, useValue: tokenService },
        { provide: AdminSessionService, useValue: adminSessionService },
        { provide: AdminSecurityService, useValue: adminSecurityService },
        { provide: AuthAuditService, useValue: authAuditService },
      ],
    }).compile();

    service = module.get(AuthService);
  });

  it('rejects login for unknown admin', async () => {
    prisma.platformAdmin.findUnique.mockResolvedValue(null);

    await expect(
      service.login(
        { email: 'missing@crmpro.local', password: 'Admin123!' },
        metadata,
      ),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    expect(adminSecurityService.logLoginFailed).toHaveBeenCalled();
  });

  it('rejects an inactive admin with the same 401 as a wrong password', async () => {
    prisma.platformAdmin.findUnique.mockResolvedValue({
      ...admin,
      isActive: false,
    });
    passwordService.verify.mockResolvedValue(true);

    await expect(
      service.login({ email: admin.email, password: 'Admin123!' }, metadata),
    ).rejects.toThrow(new UnauthorizedException('Invalid credentials'));
    expect(adminSecurityService.logLoginFailed).toHaveBeenCalledWith(
      admin.id,
      metadata,
      'inactive',
    );
  });

  it('spends a password check on an unknown email', async () => {
    prisma.platformAdmin.findUnique.mockResolvedValue(null);

    await expect(
      service.login({ email: 'nobody@example.com', password: 'x' }, metadata),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(passwordService.verifyNothing).toHaveBeenCalledWith('x');
  });

  it('revokes all sessions on refresh token reuse', async () => {
    tokenService.parseRefreshToken.mockReturnValue({
      sessionId: session.id,
      rawSecret: 'old-secret',
    });
    adminSessionService.findById.mockResolvedValue(session);
    tokenService.verifyRefreshToken.mockResolvedValue(false);

    const tx = {
      adminSession: {
        updateMany: jest.fn().mockResolvedValue({ count: 2 }),
      },
    };
    prisma.$transaction.mockImplementation(
      async (callback: (client: typeof tx) => unknown) => callback(tx),
    );

    await expect(
      service.refresh('session.old-secret', metadata),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    expect(adminSecurityService.logTokenReuse).toHaveBeenCalledWith(
      admin.id,
      metadata,
      tx,
    );
    expect(tx.adminSession.updateMany).toHaveBeenCalledWith({
      where: { adminId: admin.id, revokedAt: null },
      data: { revokedAt: expect.any(Date) },
    });
  });

  it('rotates the refresh token with a compare-and-swap on the previous hash', async () => {
    tokenService.parseRefreshToken.mockReturnValue({
      sessionId: session.id,
      rawSecret: 'old-secret',
    });
    adminSessionService.findById.mockResolvedValue(session);
    tokenService.verifyRefreshToken.mockResolvedValue(true);
    prisma.platformAdmin.findFirst.mockResolvedValue(admin);

    const tx = {
      adminSession: { updateMany: jest.fn().mockResolvedValue({ count: 1 }) },
    };
    prisma.$transaction.mockImplementation(
      async (callback: (client: typeof tx) => unknown) => callback(tx),
    );

    const result = await service.refresh('session.old-secret', metadata);

    expect(tx.adminSession.updateMany).toHaveBeenCalledWith({
      where: {
        id: session.id,
        hashedRefreshToken: session.hashedRefreshToken,
        revokedAt: null,
        expiresAt: { gt: expect.any(Date) },
      },
      data: { hashedRefreshToken: 'hashed-secret' },
    });
    expect(adminSecurityService.logTokenRefresh).toHaveBeenCalledWith(
      admin.id,
      metadata,
      tx,
    );
    expect(result.accessToken).toBe('access-token');
    expect(result.refreshToken).toBe('session.raw-secret');
  });

  it('rejects a lost rotation race without revoking other sessions', async () => {
    tokenService.parseRefreshToken.mockReturnValue({
      sessionId: session.id,
      rawSecret: 'old-secret',
    });
    adminSessionService.findById.mockResolvedValue(session);
    tokenService.verifyRefreshToken.mockResolvedValue(true);
    prisma.platformAdmin.findFirst.mockResolvedValue(admin);

    const tx = {
      adminSession: { updateMany: jest.fn().mockResolvedValue({ count: 0 }) },
    };
    prisma.$transaction.mockImplementation(
      async (callback: (client: typeof tx) => unknown) => callback(tx),
    );

    await expect(
      service.refresh('session.old-secret', metadata),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    expect(adminSecurityService.logTokenReuse).not.toHaveBeenCalled();
    expect(adminSecurityService.logTokenRefresh).not.toHaveBeenCalled();
    // The revoke-all path uses this same mock, so one call proves it never ran.
    expect(tx.adminSession.updateMany).toHaveBeenCalledTimes(1);
  });
});
