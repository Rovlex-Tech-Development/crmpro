import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { SystemService } from './system.service';

/**
 * Liveness for the container health check and the deploy's smoke test:
 * public, and it says only whether the database and Valkey answer. The
 * detailed view stays behind sign-in (GET /system/health).
 */
@Controller('health')
export class HealthController {
  constructor(private readonly systemService: SystemService) {}

  @Get()
  async getHealth() {
    const { database, redis } = await this.systemService.getLiveness();
    if (database !== 'up' || redis === 'down') {
      throw new ServiceUnavailableException({
        status: 'down',
        database,
        redis,
      });
    }
    return { status: 'ok', database, redis };
  }
}
