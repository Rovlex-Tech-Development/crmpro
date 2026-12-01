"use client";

import { IconUser } from "@tabler/icons-react";
import { CommandGroup, CommandItem } from "@crmpro/ui/command";
import {
  LEAD_QUICK_SEARCH_MIN_LENGTH,
  useLeadQuickSearch,
} from "@/features/leads/hooks";

/**
 * "Leads" group of the command palette: leads whose name or phone matches
 * what was typed. The API does the matching, so the palette's own fuzzy
 * filter is bypassed (`forceMount`).
 */
export function LeadCommandResults({
  search,
  enabled,
  onOpenLead,
}: {
  search: string;
  enabled: boolean;
  onOpenLead: (leadId: string) => void;
}) {
  const typed = search.trim().length >= LEAD_QUICK_SEARCH_MIN_LENGTH;
  const { data, isFetching } = useLeadQuickSearch(search, enabled && typed);

  if (!enabled || !typed) return null;

  const leads = data?.items ?? [];

  if (leads.length === 0) {
    return isFetching ? (
      <CommandGroup heading="Leads" forceMount>
        <p className="px-2 py-3 text-xs text-muted-foreground">Searching leads…</p>
      </CommandGroup>
    ) : null;
  }

  return (
    <CommandGroup heading="Leads" forceMount>
      {leads.map((lead) => (
        <CommandItem
          key={lead.id}
          forceMount
          // Starts with the typed text so the palette ranks the Leads group first.
          value={`${search.trim()} lead:${lead.id}`}
          onSelect={() => onOpenLead(lead.id)}
        >
          <IconUser className="size-4" stroke={1.75} />
          <span className="min-w-0 flex-1 truncate">{lead.fullName}</span>
          <span className="max-w-[55%] truncate text-xs text-muted-foreground tabular-nums">
            {[lead.primaryPhone, lead.stage.name, lead.assignee?.name ?? "Unassigned"]
              .filter(Boolean)
              .join(" · ")}
          </span>
        </CommandItem>
      ))}
    </CommandGroup>
  );
}
