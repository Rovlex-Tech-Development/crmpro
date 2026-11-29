import type { IncomingMessage } from 'node:http';
import { INestApplicationContext, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import Redis from 'ioredis';
import type { Server, ServerOptions } from 'socket.io';
import type { RedisConnectionConfig } from '@crmpro/shared';

/** Which browser origins may open the realtime socket. */
export type SocketOriginCheck = (origin: string | undefined) => boolean;

/**
 * Socket.IO over a Redis pub/sub pair, so events reach sockets on every API
 * instance. Both APIs share one Redis, and with it one event bus.
 *
 * Fails closed on origins: the `cors` option only covers HTTP long-polling,
 * so `allowRequest` checks the WebSocket handshake too. Each app passes its
 * own rule (the tenant API also accepts every workspace host).
 */
export class RedisIoAdapter extends IoAdapter {
  private adapterConstructor?: ReturnType<typeof createAdapter>;

  private readonly redisLogger = new Logger(RedisIoAdapter.name);

  constructor(
    private readonly app: INestApplicationContext,
    private readonly isAllowedOrigin: SocketOriginCheck,
  ) {
    super(app);
  }

  connectToRedis(): Promise<void> {
    const configService = this.app.get(ConfigService);

    const connection: RedisConnectionConfig = {
      host: configService.get<string>('redis.host') ?? 'localhost',
      port: configService.get<number>('redis.port') ?? 6379,
      password: configService.get<string>('redis.password'),
    };

    const pubClient = new Redis(connection);
    const subClient = pubClient.duplicate();

    // ioredis retries forever, so an auth or host failure would otherwise be silent.
    pubClient.on('error', (error: Error) => {
      this.redisLogger.error(`Redis pub client error: ${error.message}`);
    });
    subClient.on('error', (error: Error) => {
      this.redisLogger.error(`Redis sub client error: ${error.message}`);
    });

    this.adapterConstructor = createAdapter(pubClient, subClient);
    return Promise.resolve();
  }

  createIOServer(port: number, options?: ServerOptions): Server {
    const server = super.createIOServer(port, {
      ...options,
      cors: {
        origin: (
          origin: string | undefined,
          callback: (error: Error | null, allow?: boolean) => void,
        ) => callback(null, this.isAllowedOrigin(origin)),
        credentials: true,
      },
      allowRequest: (
        request: IncomingMessage,
        callback: (error: string | null | undefined, success: boolean) => void,
      ) => callback(null, this.isAllowedOrigin(request.headers.origin)),
    }) as Server;
    if (this.adapterConstructor) {
      server.adapter(this.adapterConstructor);
    }
    return server;
  }
}

/** An origin check that accepts exactly the listed origins (none: refuse all). */
export function exactOriginCheck(origins: readonly string[]): SocketOriginCheck {
  const allowed = new Set(origins);
  return (origin) => origin !== undefined && allowed.has(origin);
}
