import { ConfigService } from '@nestjs/config';
import { StorageService } from './storage.service';

describe('StorageService.getSignedUploadUrl', () => {
  const service = new StorageService(
    new ConfigService({
      storage: {
        region: 'auto',
        accessKeyId: 'test-key',
        secretAccessKey: 'test-secret',
        bucket: 'test-bucket',
        endpoint: 'http://127.0.0.1:9000',
      },
    }),
  );

  it('signs the exact body size, so storage refuses any other size', async () => {
    const { url } = await service.getSignedUploadUrl({
      key: 'tenant/t-1/uploads/file.pdf',
      contentType: 'application/pdf',
      contentLength: 1234,
      expiresInSeconds: 60,
    });

    const signedHeaders = new URL(url).searchParams
      .get('X-Amz-SignedHeaders')
      ?.split(';');
    expect(signedHeaders).toContain('content-length');
  });
});
