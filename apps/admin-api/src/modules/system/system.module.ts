import { Module } from '@nestjs/common';
import { AuthRbacModule } from '../../common/auth/auth-rbac.module';
import { AuthModule } from '../auth/auth.module';
import { HealthController } from './health.controller';
import { SystemController } from './system.controller';
import { SystemService } from './system.service';

@Module({
  imports: [AuthModule, AuthRbacModule],
  controllers: [SystemController, HealthController],
  providers: [SystemService],
})
export class SystemModule {}
