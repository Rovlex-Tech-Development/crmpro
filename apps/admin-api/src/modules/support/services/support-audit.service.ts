import { Injectable } from '@nestjs/common';
import { AdminActorType, Prisma } from '@crmpro/database';
import type { RequestSecurityMetadata } from '../../auth/auth.types';

type PrismaTx = Prisma.TransactionClient;

/**
 * Support replies and status changes write into a tenant's data (messages,
 * notifications), so each one is recorded like any other admin action.
 * Written inside the caller's transaction: no audit row, no change.
 */
@Injectable()
export class SupportAuditService {
  async logReplySent(
    tx: PrismaTx,
    actorAdminId: string,
    conversationId: string,
    metadata: RequestSecurityMetadata,
    details: { tenantId: string; messageId: string },
  ): Promise<void> {
    await this.write(tx, {
      actorAdminId,
      action: 'SUPPORT_REPLY_SENT',
      conversationId,
      metadata: { ...metadata, ...details },
    });
  }

  async logStatusChanged(
    tx: PrismaTx,
    actorAdminId: string,
    conversationId: string,
    metadata: RequestSecurityMetadata,
    details: { tenantId: string; from: string; to: string },
  ): Promise<void> {
    await this.write(tx, {
      actorAdminId,
      action: 'SUPPORT_STATUS_CHANGED',
      conversationId,
      metadata: { ...metadata, ...details },
    });
  }

  private async write(
    tx: PrismaTx,
    input: {
      actorAdminId: string;
      action: string;
      conversationId: string;
      metadata: RequestSecurityMetadata & Record<string, unknown>;
    },
  ): Promise<void> {
    const { metadata } = input;
    await tx.adminAuditLog.create({
      data: {
        actorType: AdminActorType.ADMIN,
        actorAdminId: input.actorAdminId,
        action: input.action,
        entityType: 'SupportConversation',
        entityId: input.conversationId,
        ipAddress: metadata.ipAddress ?? null,
        userAgent: metadata.userAgent ?? null,
        fingerprint: metadata.fingerprint ?? null,
        metadata: metadata as Prisma.InputJsonValue,
      },
    });
  }
}
