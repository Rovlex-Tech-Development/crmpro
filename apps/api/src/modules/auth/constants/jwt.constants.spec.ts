import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { accessTokenJwtOptions } from './jwt.constants';

describe('accessTokenJwtOptions', () => {
  const secret = 'shared-secret-that-is-at-least-32-characters';
  const config = new ConfigService({
    auth: { accessSecret: secret, accessExpiration: '15m' },
  });
  const jwt = new JwtService(accessTokenJwtOptions(config));

  it('verifies its own tokens', async () => {
    const token = jwt.sign({ sub: 'user-1' });
    await expect(jwt.verifyAsync(token)).resolves.toMatchObject({
      sub: 'user-1',
      iss: 'nomow-api',
      aud: 'nomow-web',
    });
  });

  it("rejects the admin plane's token even with the same secret", async () => {
    const adminToken = new JwtService({ secret }).sign(
      { sub: 'admin-1' },
      { issuer: 'nomow-admin-api', audience: 'nomow-admin' },
    );
    await expect(jwt.verifyAsync(adminToken)).rejects.toThrow();
  });

  it('rejects a token without issuer and audience', async () => {
    const bare = new JwtService({ secret }).sign({ sub: 'user-1' });
    await expect(jwt.verifyAsync(bare)).rejects.toThrow();
  });
});
