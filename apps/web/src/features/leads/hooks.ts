"use client";

import { useQuery } from "@tanstack/react-query";
import {
  getLeadAttachments,
  getLeadInteractions,
  getLeadTasks,
  getLostReasons,
  getLeadActivities,
  getLeadFilterPipelines,
  getLeadFilterProjects,
  getLeadFilterSources,
  getLeadFilterUsers,
  getAssignableUsers,
  getLeadQuickCounts,
  getLeadById,
  getLeadDuplicates,
  getLeadNotes,
  getLeads,
  mapUsersToFilterOptions,
  type UserFilterOption,
} from "@/features/leads/api";
import {
  buildLeadsListParams,
  useLeadsTableStore,
} from "@/features/leads/stores/leads-table-store";
import type { LeadsListParams } from "@/features/leads/types";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { usePermissions } from "@/hooks/use-permissions";
import { ApiError } from "@/lib/api/client";
import { queryKeys } from "@/lib/query/query-keys";
import { useAuthStore } from "@/stores/auth-store";

export function useLeadsListParams(search: string): LeadsListParams {
  const page = useLeadsTableStore((s) => s.page);
  const limit = useLeadsTableStore((s) => s.limit);
  const sortBy = useLeadsTableStore((s) => s.sortBy);
  const sortOrder = useLeadsTableStore((s) => s.sortOrder);
  const filters = useLeadsTableStore((s) => s.filters);
  const debouncedSearch = useDebouncedValue(search, 400);

  return buildLeadsListParams(debouncedSearch, {
    page,
    limit,
    sortBy,
    sortOrder,
    filters,
  });
}

export function useLeads(params?: LeadsListParams) {
  const status = useAuthStore((state) => state.status);

  return useQuery({
    queryKey: queryKeys.leads.list(params),
    queryFn: () => getLeads(params),
    enabled: status === "authenticated",
    placeholderData: (previous) => previous,
  });
}

/** Shortest typed text that searches leads (names, phones). */
export const LEAD_QUICK_SEARCH_MIN_LENGTH = 2;

/**
 * Top matches for a quick lookup (command palette): the leads list search
 * (name, phone in any format, email), every status, most recently updated
 * first. Off until `enabled` and enough text is typed.
 */
export function useLeadQuickSearch(search: string, enabled: boolean) {
  const status = useAuthStore((state) => state.status);
  const term = useDebouncedValue(search.trim(), 250);
  const params: LeadsListParams = {
    search: term,
    page: 1,
    limit: 6,
    sortBy: "updatedAt",
    sortOrder: "desc",
  };

  return useQuery({
    queryKey: queryKeys.leads.list(params),
    queryFn: () => getLeads(params),
    enabled:
      enabled &&
      status === "authenticated" &&
      term.length >= LEAD_QUICK_SEARCH_MIN_LENGTH,
    staleTime: 30 * 1000,
  });
}

export function useLead(id: string | undefined) {
  const status = useAuthStore((state) => state.status);

  return useQuery({
    queryKey: queryKeys.leads.detail(id ?? ""),
    queryFn: () => getLeadById(id!),
    enabled: status === "authenticated" && Boolean(id),
    // A missing (or merged-away) lead won't appear on retry.
    retry: (failureCount, error) =>
      !(error instanceof ApiError && error.status === 404) && failureCount < 1,
  });
}

/** Possible duplicates of a lead (only fetched when the caller can merge). */
export function useLeadDuplicates(leadId: string | undefined, enabled = true) {
  const status = useAuthStore((state) => state.status);

  return useQuery({
    queryKey: [...queryKeys.leads.detail(leadId ?? ""), "duplicates"],
    queryFn: () => getLeadDuplicates(leadId!),
    enabled: enabled && status === "authenticated" && Boolean(leadId),
  });
}

const FILTER_OPTIONS_STALE_MS = 5 * 60 * 1000;

function useIsAuthenticated() {
  return useAuthStore((state) => state.status) === "authenticated";
}

/** Pipelines with their stages (filters, board, move stage). */
export function useLeadPipelines() {
  const enabled = useIsAuthenticated();

  return useQuery({
    queryKey: ["leads", "filter-options", "pipelines"],
    queryFn: async () => {
      const data = await getLeadFilterPipelines();
      return data.items.map((pipeline) => ({
        id: pipeline.id,
        name: pipeline.name,
        isDefault: pipeline.isDefault,
        stages: pipeline.stages.map((stage) => ({
          id: stage.id,
          name: stage.name,
          color: stage.color,
          sortOrder: stage.sortOrder,
          icon: stage.icon,
          isClosed: stage.isClosed,
          closeType: stage.closeType,
        })),
      }));
    },
    enabled,
    staleTime: FILTER_OPTIONS_STALE_MS,
  });
}

export function useLeadSources() {
  const enabled = useIsAuthenticated();

  return useQuery({
    queryKey: ["leads", "filter-options", "sources"],
    queryFn: async () => (await getLeadFilterSources()).items,
    enabled,
    staleTime: FILTER_OPTIONS_STALE_MS,
  });
}

export function useLeadProjects() {
  const enabled = useIsAuthenticated();

  return useQuery({
    queryKey: ["leads", "filter-options", "projects"],
    queryFn: async () => (await getLeadFilterProjects()).items,
    enabled,
    staleTime: FILTER_OPTIONS_STALE_MS,
  });
}

/**
 * People for owner names and pickers. With `user.read` this is the full
 * active user list; without it (agents) the API's assignable people (the
 * caller's team), so no screen calls `GET /users` without the permission.
 */
export function useLeadUsers() {
  const enabled = useIsAuthenticated();
  const { can } = usePermissions();
  const canReadUsers = can("user.read");

  return useQuery({
    queryKey: ["leads", "filter-options", "users", canReadUsers ? "all" : "assignable"],
    queryFn: async (): Promise<UserFilterOption[]> =>
      canReadUsers
        ? mapUsersToFilterOptions((await getLeadFilterUsers()).items)
        : (await getAssignableUsers()).items,
    enabled,
    staleTime: FILTER_OPTIONS_STALE_MS,
  });
}

/** Open leads in scope per quick view (chip counts). */
export function useLeadQuickCounts() {
  const enabled = useIsAuthenticated();

  return useQuery({
    queryKey: [...queryKeys.leads.all(), "quick-counts"],
    queryFn: getLeadQuickCounts,
    enabled,
    staleTime: 30 * 1000,
  });
}

/** Every option list at once; prefer the single hooks to fetch only what a screen needs. */
export function useLeadFilterOptions() {
  return {
    pipelines: useLeadPipelines(),
    sources: useLeadSources(),
    users: useLeadUsers(),
    projects: useLeadProjects(),
  };
}

export function useLeadNotes(leadId: string | undefined) {
  const status = useAuthStore((state) => state.status);

  return useQuery({
    queryKey: [...queryKeys.leads.detail(leadId ?? ""), "notes"],
    queryFn: () => getLeadNotes(leadId!),
    enabled: status === "authenticated" && Boolean(leadId),
  });
}

export function useLeadActivities(leadId: string | undefined) {
  const status = useAuthStore((state) => state.status);

  return useQuery({
    queryKey: [...queryKeys.leads.detail(leadId ?? ""), "activities"],
    queryFn: async () => (await getLeadActivities(leadId!)).items,
    enabled: status === "authenticated" && Boolean(leadId),
  });
}

export function useLostReasons(includeInactive = false) {
  const status = useAuthStore((state) => state.status);

  return useQuery({
    queryKey: ["lost-reasons", { includeInactive }],
    queryFn: () => getLostReasons(includeInactive),
    enabled: status === "authenticated",
    staleTime: 5 * 60 * 1000,
  });
}

export function useLeadTasks(leadId: string | undefined) {
  const status = useAuthStore((state) => state.status);

  return useQuery({
    queryKey: [...queryKeys.leads.detail(leadId ?? ""), "tasks"],
    queryFn: async () => (await getLeadTasks(leadId!)).items,
    enabled: status === "authenticated" && Boolean(leadId),
  });
}

export function useLeadInteractions(leadId: string | undefined) {
  const status = useAuthStore((state) => state.status);

  return useQuery({
    queryKey: [...queryKeys.leads.detail(leadId ?? ""), "interactions"],
    queryFn: () => getLeadInteractions(leadId!),
    enabled: status === "authenticated" && Boolean(leadId),
  });
}

export function useLeadAttachments(leadId: string | undefined) {
  const status = useAuthStore((state) => state.status);

  return useQuery({
    queryKey: [...queryKeys.leads.detail(leadId ?? ""), "attachments"],
    queryFn: () => getLeadAttachments(leadId!),
    enabled: status === "authenticated" && Boolean(leadId),
  });
}
