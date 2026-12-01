"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Button } from "@crmpro/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@crmpro/ui/select";
import { cn } from "@/lib/utils";
import {
  DASHBOARD_PERIODS,
  defaultDashboardPeriod,
  parseDashboardPeriod,
  type DashboardPeriod,
} from "@/features/dashboard/v2/period";
import { NeedsAttentionSection } from "@/features/dashboard/v2/sections/attention/attention-section";
import { LossesSection } from "@/features/dashboard/v2/sections/losses/losses-section";
import { MoneySection } from "@/features/dashboard/v2/sections/money/money-section";
import { SourcesSection } from "@/features/dashboard/v2/sections/sources/sources-section";
import { TeamSection } from "@/features/dashboard/v2/sections/team/team-section";

/**
 * Owner / manager dashboard (spec §5), organised by the five questions an
 * owner asks. Each section loads on its own; managers see their scope.
 * The period lives in `?period=`, so a refresh or a shared link keeps it.
 */
export function DashboardV2Page() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  // Picked once per visit: the first days of a month open on the last 30 days.
  const [fallback] = useState(() => defaultDashboardPeriod(new Date()));
  const period = parseDashboardPeriod(searchParams.get("period")) ?? fallback;

  const setPeriod = (next: DashboardPeriod) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("period", next);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  return (
    <div className="space-y-6 px-4 py-5 md:px-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Dashboard</h1>
          <p className="mt-0.5 text-xs text-muted-foreground">
            What needs you now, money, the team, sources and losses
          </p>
        </div>

        {/* Phones: a select, so "Last 90 days" never wraps. */}
        <Select value={period} onValueChange={(next) => setPeriod(next as DashboardPeriod)}>
          <SelectTrigger className="w-full sm:hidden" aria-label="Period">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {DASHBOARD_PERIODS.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div
          className="hidden items-center rounded-lg border bg-muted/40 p-1 sm:inline-flex"
          role="group"
          aria-label="Period"
        >
          {DASHBOARD_PERIODS.map((item) => (
            <Button
              key={item.value}
              type="button"
              size="sm"
              variant={period === item.value ? "default" : "ghost"}
              className={cn(
                "rounded-md px-3 whitespace-nowrap",
                period !== item.value && "text-muted-foreground hover:text-foreground",
              )}
              aria-pressed={period === item.value}
              onClick={() => setPeriod(item.value)}
            >
              {item.label}
            </Button>
          ))}
        </div>
      </div>

      <NeedsAttentionSection period={period} />
      <MoneySection period={period} />
      <TeamSection period={period} />
      <SourcesSection period={period} />
      <LossesSection period={period} />
    </div>
  );
}
