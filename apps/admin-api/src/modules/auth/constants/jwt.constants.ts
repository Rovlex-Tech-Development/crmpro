import type { ConfigService } from '@nestjs/config';
import type { JwtModuleOptions } from '@nestjs/jwt';
import type { StringValue } from 'ms';

/**
 * Access tokens are pinned to one algorithm and carry this plane's issuer
 * and audience. The platform admin and tenant APIs then reject each other's
 * tokens even if they were ever given the same secret.
 */
export const JWT_ALGORITHM = 'HS256';
export const JWT_ISSUER = 'nomow-admin-api';
export const JWT_AUDIENCE = 'nomow-admin';

/** JwtModule options for every module that signs or verifies access tokens. */
export function accessTokenJwtOptions(
  configService: ConfigService,
): JwtModuleOptions {
  return {
    secret: configService.getOrThrow<string>('auth.accessSecret'),
    signOptions: {
      algorithm: JWT_ALGORITHM,
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
      expiresIn: configService.getOrThrow<string>(
        'auth.accessExpiration',
      ) as StringValue,
    },
    verifyOptions: {
      algorithms: [JWT_ALGORITHM],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    },
  };
}
