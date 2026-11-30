import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { Logger, OnModuleDestroy } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { TenantAccessService } from '../../common/tenant-access/tenant-access.service';
import { AccessTokenPayload } from '../auth/types/jwt-payload.type';
import {
  ADMIN_BROADCAST_ROOM,
  REALTIME_EVENTS,
  tenantRoom,
  userRoom,
} from '@crmpro/shared/realtime';

interface SocketAuth {
  userId: string;
  tenantId: string;
  sessionId: string;
}

/**
 * Sessions are checked when a socket connects; after that a revoked session
 * (sign-out, password reset, deactivation, suspension) would keep receiving
 * events. Every minute the gateway re-reads the sessions of its own sockets
 * in one query and disconnects those that are no longer live.
 */
const SESSION_RECHECK_INTERVAL_MS = 60_000;

interface SocketData {
  auth?: SocketAuth;
}

@WebSocketGateway()
export class RealtimeGateway
  implements
    OnGatewayInit,
    OnGatewayConnection,
    OnGatewayDisconnect,
    OnModuleDestroy
{
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(RealtimeGateway.name);
  private sessionRecheck?: NodeJS.Timeout;

  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
    private readonly tenantAccessService: TenantAccessService,
  ) {}

  async handleConnection(client: Socket) {
    try {
      const auth = await this.authenticate(client);

      (client.data as SocketData).auth = auth;
      await client.join(userRoom(auth.userId));
      // Tenant room only ever receives data-free "invalidate" hints, so it is
      // safe regardless of each member's lead scope (data is refetched via API).
      await client.join(tenantRoom(auth.tenantId));
      this.logger.debug(`User ${auth.userId} connected to websocket`);
    } catch (error) {
      this.logger.warn(
        `WebSocket connection rejected: ${(error as Error).message}`,
      );
      client.disconnect();
    }
  }

  afterInit(): void {
    this.sessionRecheck = setInterval(() => {
      void this.disconnectEndedSessions();
    }, SESSION_RECHECK_INTERVAL_MS);
    this.sessionRecheck.unref();
  }

  onModuleDestroy(): void {
    clearInterval(this.sessionRecheck);
  }

  /** Disconnects this instance's sockets whose session was revoked or expired. */
  async disconnectEndedSessions(): Promise<void> {
    const socketsBySession = new Map<string, Socket[]>();
    for (const socket of this.server.sockets.sockets.values()) {
      const sessionId = (socket.data as SocketData).auth?.sessionId;
      if (!sessionId) continue;
      socketsBySession.set(sessionId, [
        ...(socketsBySession.get(sessionId) ?? []),
        socket,
      ]);
    }
    if (socketsBySession.size === 0) return;

    try {
      const live = await this.prisma.userSession.findMany({
        where: {
          id: { in: [...socketsBySession.keys()] },
          revokedAt: null,
          expiresAt: { gt: new Date() },
        },
        select: { id: true },
      });
      const liveIds = new Set(live.map((session) => session.id));
      for (const [sessionId, sockets] of socketsBySession) {
        if (liveIds.has(sessionId)) continue;
        for (const socket of sockets) socket.disconnect(true);
      }
    } catch (error) {
      this.logger.warn(`Session recheck failed: ${(error as Error).message}`);
    }
  }

  handleDisconnect() {
    this.logger.debug('Client disconnected');
  }

  @SubscribeMessage(REALTIME_EVENTS.TYPING)
  async handleTyping(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { conversationId: string; isTyping: boolean },
  ) {
    const auth = (client.data as SocketData).auth;
    if (!auth) {
      return;
    }

    if (
      typeof payload?.conversationId !== 'string' ||
      typeof payload?.isTyping !== 'boolean'
    ) {
      return;
    }

    // Only the creator of a support conversation may emit typing events for
    // it — never trust client-supplied room targets.
    const conversation = await this.prisma.supportConversation.findFirst({
      where: {
        id: payload.conversationId,
        tenantId: auth.tenantId,
        createdByUserId: auth.userId,
      },
      select: { id: true },
    });

    if (!conversation) {
      return;
    }

    this.server.to(ADMIN_BROADCAST_ROOM).emit(REALTIME_EVENTS.TYPING, {
      conversationId: conversation.id,
      actorType: 'USER',
      isTyping: payload.isTyping,
    });
  }

  /**
   * Mirrors the HTTP JWT strategy: signature verification alone is not
   * enough — the session row, user state and tenant accessibility are all
   * re-checked so revoked sessions cannot hold a socket open.
   */
  private async authenticate(client: Socket): Promise<SocketAuth> {
    const authHeader = client.handshake.headers.authorization;
    const handshakeAuth = client.handshake.auth as
      | { token?: unknown }
      | undefined;
    const handshakeToken =
      typeof handshakeAuth?.token === 'string' ? handshakeAuth.token : '';
    const token = authHeader?.split(' ')[1] || handshakeToken;

    if (!token) {
      throw new Error('No token provided');
    }

    const payload =
      await this.jwtService.verifyAsync<AccessTokenPayload>(token);

    if (
      typeof payload?.sub !== 'string' ||
      typeof payload?.tenantId !== 'string' ||
      typeof payload?.sessionId !== 'string'
    ) {
      throw new Error('Invalid token payload');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        tenantId: true,
        isActive: true,
        deletedAt: true,
        tenant: { select: { id: true, deletedAt: true } },
      },
    });

    if (
      !user ||
      !user.isActive ||
      user.deletedAt !== null ||
      user.tenantId !== payload.tenantId ||
      !user.tenant ||
      user.tenant.deletedAt !== null
    ) {
      throw new Error('User is not active');
    }

    await this.tenantAccessService.assertTenantAccessible(user.tenantId);

    const session = await this.prisma.userSession.findUnique({
      where: { id: payload.sessionId },
      select: {
        userId: true,
        revokedAt: true,
        expiresAt: true,
      },
    });

    if (
      !session ||
      session.userId !== payload.sub ||
      session.revokedAt !== null ||
      session.expiresAt <= new Date()
    ) {
      throw new Error('Session is not active');
    }

    return {
      userId: user.id,
      tenantId: user.tenantId,
      sessionId: payload.sessionId,
    };
  }
}
