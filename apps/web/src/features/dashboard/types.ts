/**
 * Dashboard / analytics types from CRM API `analytics.types.ts`.
 */

export interface PipelineStageSnapshot {
  stageId: string;
  name: string;
  count: number;
  avgDaysInStage: number | null;
}

export interface PipelineAnalyticsData {
  pipelineId: string;
  pipelineName: string;
  stages: PipelineStageSnapshot[];
}
