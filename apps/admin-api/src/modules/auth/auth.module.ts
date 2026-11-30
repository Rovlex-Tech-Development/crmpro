import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { accessTokenJwtOptions } from './constants/jwt.constants';
import { AuthRbacModule } from '../../common/auth/auth-rbac.module';
import { RateLimitModule } from '../../common/rate-limit/rate-limit.module';
import { SecurityModule } from '../../common/security/security.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { TokenService } from './token.service';
import { JwtStrategy } from './strategies/jwt.strategy';
import { AdminSecurityService } from './services/admin-security.service';
import { AdminSessionService } from './services/admin-session.service';
import { AuthAuditService } from './services/auth-audit.service';

@Module({
  imports: [
    AuthRbacModule,
    RateLimitModule,
    SecurityModule,
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: accessTokenJwtOptions,
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    TokenService,
    JwtStrategy,
    AdminSessionService,
    AdminSecurityService,
    AuthAuditService,
  ],
  exports: [
    AuthService,
    TokenService,
    AuthRbacModule,
    AdminSessionService,
    AdminSecurityService,
  ],
})
export class AuthModule {}
