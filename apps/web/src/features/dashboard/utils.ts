import type { CSSProperties } from "react";

export const DASHBOARD_CHART_HEIGHT = 176;

/** Header strip inside list panels (px). */
export const DASHBOARD_LIST_HEADER_HEIGHT = 30;

/** Body row height inside list panels (px). */
export const DASHBOARD_LIST_ROW_HEIGHT = 52;

export function getDashboardListPanelHeight(rowCount: number): number {
  return DASHBOARD_LIST_HEADER_HEIGHT + rowCount * DASHBOARD_LIST_ROW_HEIGHT;
}

/** Row count used to sync pipeline stages vs trends day list height. */
export function getDashboardListRowCount(
  stageCount: number | undefined,
  hasTrends: boolean,
): number {
  const stages = stageCount ?? 0;
  const trendRows = hasTrends ? 7 : 0;
  return Math.max(stages, trendRows, 1);
}

export const DASHBOARD_ENTER_CLASS = "dashboard-enter";

export function dashboardEnterStyle(index: number): CSSProperties {
  return { animationDelay: `${index * 40}ms` };
}
