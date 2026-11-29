import { Module } from '@nestjs/common';
import { AuthRbacModule } from '../../common/auth/auth-rbac.module';
import { EntitlementsModule } from '../../common/entitlements/entitlements.module';
import { AuditModule } from '../audit/audit.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { TargetsModule } from '../targets/targets.module';
import { DashboardAttentionService } from './dashboard-v2/dashboard-attention.service';
import { DashboardLossesService } from './dashboard-v2/dashboard-losses.service';
import { DashboardMoneyService } from './dashboard-v2/dashboard-money.service';
import { DashboardPeriodService } from './dashboard-v2/dashboard-period.service';
import { DashboardSourcesService } from './dashboard-v2/dashboard-sources.service';
import { DashboardTeamService } from './dashboard-v2/dashboard-team.service';
import { DashboardV2Controller } from './dashboard-v2/dashboard-v2.controller';
import { AnalyticsInvalidationListener } from './analytics-invalidation.listener';
import { AnalyticsInvalidationService } from './analytics-invalidation.service';
import { PipelineAnalyticsService } from './services/pipeline-analytics.service';

/** The dashboard (GET /analytics/v2/*). The v1 endpoints had no client left. */
@Module({
  imports: [
    AuthRbacModule,
    EntitlementsModule,
    TargetsModule,
    // Dashboard v2 "nudge agent" (in-app notification + audit row).
    NotificationsModule,
    AuditModule,
  ],
  controllers: [DashboardV2Controller],
  providers: [
    PipelineAnalyticsService,
    AnalyticsInvalidationService,
    AnalyticsInvalidationListener,
    DashboardPeriodService,
    DashboardAttentionService,
    DashboardMoneyService,
    DashboardTeamService,
    DashboardSourcesService,
    DashboardLossesService,
  ],
})
export class AnalyticsModule {}
