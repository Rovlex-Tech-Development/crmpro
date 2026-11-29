import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { accessTokenJwtOptions } from './constants/jwt.constants';
import { AuthRbacModule } from '../../common/auth/auth-rbac.module';
import { RateLimitModule } from '../../common/rate-limit/rate-limit.module';
import { TenantAccessModule } from '../../common/tenant-access/tenant-access.module';
import { UsersModule } from '../users/users.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtStrategy } from './strategies/jwt.strategy';
import { TokenService } from './token.service';
import { AccountRecoveryController } from './account-recovery.controller';
import { AuditModule } from '../audit/audit.module';
import { AccountRecoveryService } from './services/account-recovery.service';

@Module({
  imports: [
    AuthRbacModule,
    RateLimitModule,
    TenantAccessModule,
    AuditModule,
    UsersModule,
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: accessTokenJwtOptions,
    }),
  ],
  controllers: [AuthController, AccountRecoveryController],
  providers: [AuthService, TokenService, JwtStrategy, AccountRecoveryService],
  exports: [TokenService],
})
export class AuthModule {}
