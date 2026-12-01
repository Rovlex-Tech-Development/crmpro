"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useOrganization } from "@/features/organization/hooks";
import { usePermissions } from "@/hooks/use-permissions";
import { queryKeys } from "@/lib/query/query-keys";
import { useAuthStore } from "@/stores/auth-store";
import { getDealCatalogSummary, getDeals, getLeadDeals } from "./api";
import type { DealCatalogStat, DealsListParams } from "./types";

export function useDeals(params: DealsListParams) {
  const status = useAuthStore((state) => state.status);

  return useQuery({
    queryKey: queryKeys.deals.list(params),
    queryFn: () => getDeals(params),
    enabled: status === "authenticated",
    placeholderData: (previous) => previous,
  });
}

/** Deal numbers per catalog entry, for the Projects and Developers lists. */
export interface DealCatalogStats {
  byProject: Map<string, DealCatalogStat>;
  byDeveloper: Map<string, DealCatalogStat>;
  currency: string;
}

/**
 * Live deals and contracted revenue per project and developer. Null for
 * people who can't read deals (the lists then hide those columns).
 */
export function useDealCatalogStats(): DealCatalogStats | null {
  const { can } = usePermissions();
  const status = useAuthStore((state) => state.status);
  const canRead = can("deal.read");
  const { data: organization } = useOrganization();
  const query = useQuery({
    // Under deals.all(), so every deal change refreshes it.
    queryKey: [...queryKeys.deals.all(), "by-project"],
    queryFn: getDealCatalogSummary,
    enabled: status === "authenticated" && canRead,
  });
  const currency = organization?.settings.currency ?? "EGP";

  return useMemo(() => {
    if (!canRead) return null;
    return {
      byProject: new Map((query.data?.projects ?? []).map((row) => [row.projectId, row])),
      byDeveloper: new Map((query.data?.developers ?? []).map((row) => [row.developerId, row])),
      currency,
    };
  }, [canRead, query.data, currency]);
}

/** A lead's deal history (live first by date; cancelled ones included). */
export function useLeadDeals(leadId: string | undefined) {
  const { can } = usePermissions();

  return useQuery({
    queryKey: queryKeys.deals.forLead(leadId ?? ""),
    queryFn: () => getLeadDeals(leadId!),
    enabled: can("deal.read") && Boolean(leadId),
  });
}
