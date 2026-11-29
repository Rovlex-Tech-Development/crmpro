import { ServiceUnavailableException } from '@nestjs/common';
import { HealthController } from './health.controller';
import type { SystemService } from './system.service';

describe('HealthController', () => {
  const controllerWith = (database: string, redis: string) =>
    new HealthController({
      getLiveness: jest.fn().mockResolvedValue({ database, redis }),
    } as unknown as SystemService);

  it('answers ok when the database and Valkey answer', async () => {
    await expect(controllerWith('up', 'up').getHealth()).resolves.toEqual({
      status: 'ok',
      database: 'up',
      redis: 'up',
    });
  });

  it('answers 503 when the database is down, so the container turns unhealthy', async () => {
    await expect(
      controllerWith('down', 'up').getHealth(),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it('answers 503 when Valkey is down', async () => {
    await expect(
      controllerWith('up', 'down').getHealth(),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
});
