"use client";

import Link from "next/link";
import {
  Area,
  ComposedChart,
  CartesianGrid,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AppIcons } from "@/components/icons/app-icons";
import { Badge } from "@crmpro/ui/badge";
import { DashboardSectionCard } from "@/features/dashboard/components/dashboard-section-card";
import { formatChartDate, formatCompactMoney, formatCompactNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { DashboardMoney, MoneyTarget } from "./money-types";

interface MoneyTrendChartProps {
  trend: DashboardMoney["trend"];
  period: DashboardMoney["period"];
  currency: string;
  previousLabel: string;
  /** Revenue target of the window: drawn as a straight pace line. */
  target: MoneyTarget | null;
  /** Shown when nothing was contracted in the window, e.g. the open reservations. */
  emptyContext?: { text: string; href: string };
}

interface ChartRow {
  index: number;
  date: string | null;
  previousDate: string | null;
  /** Running totals; null outside the window. */
  current: number | null;
  previous: number | null;
  pace: number | null;
}

const ROLLING_LABELS: Partial<Record<DashboardMoney["period"]["key"], [string, string]>> = {
  "last-30-days": ["Last 30 days", "Previous 30 days"],
  "last-90-days": ["Last 90 days", "Previous 90 days"],
};

/** "Nov" from "2026-11" (a label: no time zone shift). */
function monthShort(month: string, delta = 0): string {
  const [year, monthNumber] = month.split("-").map(Number);
  return new Intl.DateTimeFormat(undefined, { month: "short", timeZone: "UTC" }).format(
    new Date(Date.UTC(year, monthNumber - 1 + delta, 1)),
  );
}

function daysInMonth(month: string): number {
  const [year, monthNumber] = month.split("-").map(Number);
  return new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
}

/** Legend names: month names for calendar months, else the rolling window. */
export function trendSeriesLabels(period: DashboardMoney["period"]): [string, string] {
  if (period.month) return [monthShort(period.month), monthShort(period.month, -1)];
  return ROLLING_LABELS[period.key] ?? ["This period", "Previous period"];
}

/**
 * Running totals per bucket, and where an even pace to the target would be.
 * Calendar months pace over the whole month (so month to date ends at
 * "expected by now"); rolling windows over the window.
 */
function buildRows(
  trend: DashboardMoney["trend"],
  period: DashboardMoney["period"],
  target: MoneyTarget | null,
): ChartRow[] {
  const currentBuckets = trend.points.filter((point) => point.date !== null).length;
  const paceDays = period.month ? daysInMonth(period.month) : currentBuckets;
  let current = 0;
  let previous = 0;
  return trend.points.map((point, index) => {
    if (point.current !== null) current += point.current;
    if (point.previous !== null) previous += point.previous;
    const pace =
      target && target.value > 0 && point.date !== null && paceDays > 0
        ? (target.value * Math.min(index + 1, paceDays)) / paceDays
        : null;
    return {
      index,
      date: point.date,
      previousDate: point.previousDate,
      current: point.current === null ? null : current,
      previous: point.previous === null ? null : previous,
      pace,
    };
  });
}

/**
 * Cumulative contracted revenue through the window against the previous
 * window and an even pace to the revenue target: "are we on track?".
 */
export function MoneyTrendChart({
  trend,
  period,
  currency,
  previousLabel,
  target,
  emptyContext,
}: MoneyTrendChartProps) {
  const rows = buildRows(trend, period, target);
  const total = trend.points.reduce((sum, point) => sum + (point.current ?? 0), 0);
  const previousTotal = trend.points.reduce((sum, point) => sum + (point.previous ?? 0), 0);
  const hasPace = rows.some((row) => row.pace !== null);
  const empty = total === 0 && previousTotal === 0 && !hasPace;
  const [currentName, previousName] = trendSeriesLabels(period);
  const byDayOfMonth = Boolean(period.month);
  const weekly = trend.granularity === "week";
  const money = (value: number) => formatCompactMoney(value, currency);

  const tickLabel = (index: number) => {
    const row = rows[index];
    if (!row) return "";
    if (byDayOfMonth) return String(index + 1);
    const date = row.date ?? row.previousDate;
    return date ? formatChartDate(date) : "";
  };

  return (
    <DashboardSectionCard
      icon={AppIcons.trendingUp}
      title="Revenue trend"
      subtitle={`Contracted revenue so far, ${previousLabel}`}
      badges={
        <>
          <Badge variant="secondary" className="h-5 gap-1 px-1.5 text-[10px] tabular-nums">
            <span className="size-1.5 rounded-full bg-[var(--chart-1)]" />
            {currentName} {money(total)}
          </Badge>
          <Badge variant="outline" className="h-5 gap-1 px-1.5 text-[10px] tabular-nums">
            <span className="size-1.5 rounded-full bg-muted-foreground/50" />
            {previousName} {money(previousTotal)}
          </Badge>
        </>
      }
      className="h-full"
      contentClassName="flex flex-1 flex-col gap-2 pt-2.5"
    >
      {empty ? (
        <div className="flex min-h-44 flex-1 flex-col items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
          <p>No contracted revenue in either period.</p>
          {emptyContext ? <EmptyContextLink context={emptyContext} /> : null}
        </div>
      ) : (
        <>
          <div className="min-h-44 w-full min-w-0 flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={rows} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="moneyCurrentGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--chart-1)" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="var(--chart-1)" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-border/50" />
                <XAxis
                  dataKey="index"
                  type="number"
                  domain={[0, Math.max(rows.length - 1, 1)]}
                  tickLine={false}
                  axisLine={false}
                  minTickGap={24}
                  tickFormatter={tickLabel}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  width={44}
                  tickFormatter={(value: number) => formatCompactNumber(value)}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    const row = payload?.[0]?.payload as ChartRow | undefined;
                    if (!active || !row) return null;
                    const prefix = weekly ? "Week of " : "";
                    return (
                      <div className="space-y-0.5 rounded-md border bg-popover px-2.5 py-1.5 text-xs shadow-md">
                        {row.date !== null && row.current !== null ? (
                          <p className="font-medium">
                            {prefix}
                            {formatChartDate(row.date)}: {money(row.current)} so far
                          </p>
                        ) : null}
                        {row.previousDate !== null && row.previous !== null ? (
                          <p className="text-muted-foreground">
                            {prefix}
                            {formatChartDate(row.previousDate)}: {money(row.previous)} so far
                          </p>
                        ) : null}
                        {row.pace !== null ? (
                          <p className="text-muted-foreground">Target pace: {money(row.pace)}</p>
                        ) : null}
                      </div>
                    );
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="previous"
                  name={previousName}
                  stroke="var(--muted-foreground)"
                  strokeOpacity={0.5}
                  strokeDasharray="4 3"
                  fill="none"
                  strokeWidth={1.5}
                  connectNulls={false}
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="current"
                  name={currentName}
                  stroke="var(--chart-1)"
                  fill="url(#moneyCurrentGradient)"
                  strokeWidth={2}
                  connectNulls={false}
                  isAnimationActive={false}
                />
                {hasPace ? (
                  <Line
                    type="linear"
                    dataKey="pace"
                    name="Target pace"
                    stroke="var(--foreground)"
                    strokeOpacity={0.35}
                    strokeDasharray="2 3"
                    strokeWidth={1.25}
                    dot={false}
                    activeDot={false}
                    isAnimationActive={false}
                  />
                ) : null}
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <LegendSwatch className="h-0.5 rounded-full bg-[var(--chart-1)]" label={currentName} />
              <LegendSwatch className="border-t border-dashed border-muted-foreground/60" label={previousName} />
              {hasPace ? (
                <LegendSwatch className="border-t border-dotted border-foreground/40" label="Target pace" />
              ) : null}
            </span>
            {total === 0 && emptyContext ? <EmptyContextLink context={emptyContext} /> : null}
          </div>
        </>
      )}
    </DashboardSectionCard>
  );
}

function LegendSwatch({ className, label }: { className: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={cn("w-3", className)} aria-hidden />
      {label}
    </span>
  );
}

function EmptyContextLink({ context }: { context: { text: string; href: string } }) {
  return (
    <Link href={context.href} className="font-medium text-primary hover:underline">
      {context.text} →
    </Link>
  );
}
