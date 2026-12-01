"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@crmpro/ui/command";
import {
  accountRoutes,
  navGroups,
  settingsNavGroups,
  utilityRoutes,
} from "@/config/routes";
import { quickActions } from "@/config/quick-actions";
import { LeadCommandResults } from "@/features/leads/components/lead-command-results";
import { LEAD_QUICK_SEARCH_MIN_LENGTH, useLeadQuickSearch } from "@/features/leads/hooks";
import { usePermissions } from "@/hooks/use-permissions";
import { useRunQuickAction } from "@/hooks/use-run-quick-action";
import { useUIStore } from "@/stores/ui-store";

/**
 * Global command palette.
 *
 * The `.cmd-palette-content` class in globals.css keeps the dialog exactly
 * centered while preserving a subtle scale/fade animation.
 *
 * Navigation and quick actions from route config, plus leads matching the
 * typed name or phone (the leads list search). Projects and people are not
 * searched yet.
 */
export function CommandPalette() {
  const router = useRouter();
  const open = useUIStore((state) => state.commandPaletteOpen);
  const toggle = useUIStore((state) => state.toggleCommandPalette);
  const close = useUIStore((state) => state.closeCommandPalette);
  const pathname = usePathname();
  const { can, canAccessRoute } = usePermissions();
  const [search, setSearch] = useState("");
  const runQuickAction = useRunQuickAction();
  // The Leads group bypasses the palette's own filter, so the palette would call
  // itself empty while leads are listed. Same query as the group: served from cache.
  const searchLeads = open && can("lead.read") && search.trim().length >= LEAD_QUICK_SEARCH_MIN_LENGTH;
  const leadSearch = useLeadQuickSearch(search, searchLeads);
  const leadsShowing = searchLeads && (leadSearch.isFetching || (leadSearch.data?.items.length ?? 0) > 0);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key?.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        toggle();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [toggle]);

  const closePalette = () => {
    close();
    setSearch("");
  };

  const go = (href: string) => {
    closePalette();
    router.push(href);
  };

  // On the leads page the list's own filters stay in the URL; elsewhere the
  // lead opens on a plain leads list.
  const openLead = (leadId: string) => {
    const params = new URLSearchParams(pathname === "/leads" ? window.location.search : "");
    params.set("id", leadId);
    go(`/leads?${params.toString()}`);
  };

  const searchableGroups = [
    ...navGroups,
    {
      label: "Settings",
      routes: settingsNavGroups.flatMap((group) => group.routes),
    },
    { label: "Account", routes: [...accountRoutes, ...utilityRoutes] },
  ]
    .map((group) => ({
      ...group,
      routes: group.routes.filter(
        (route) => route.searchable && canAccessRoute(route),
      ),
    }))
    .filter((group) => group.routes.length > 0);

  const visibleActions = quickActions.filter(canAccessRoute);

  return (
    <CommandDialog
      open={open}
      onOpenChange={(next) => (next ? undefined : closePalette())}
      title="Command Palette"
      description="Search routes and actions"
      className="cmd-palette-content"
    >
      <CommandInput
        placeholder={can("lead.read") ? "Search leads, or jump to..." : "Search or jump to..."}
        value={search}
        onValueChange={setSearch}
      />
      <CommandList>
        {leadsShowing ? null : <CommandEmpty>No results found.</CommandEmpty>}

        <LeadCommandResults
          search={search}
          enabled={open && can("lead.read")}
          onOpenLead={openLead}
        />

        {searchableGroups.map((group) => (
          <CommandGroup key={group.label} heading={group.label}>
            {group.routes.map((route) => {
              const Icon = route.icon;
              return (
                <CommandItem
                  key={route.href}
                  value={`${route.label} ${route.keywords.join(" ")}`}
                  onSelect={() => go(route.href)}
                >
                  <Icon className="size-4" stroke={1.75} />
                  <span>{route.label}</span>
                </CommandItem>
              );
            })}
          </CommandGroup>
        ))}

        {visibleActions.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Actions">
              {visibleActions.map((action) => {
                const Icon = action.icon;
                return (
                  <CommandItem
                    key={action.label}
                    value={action.label}
                    onSelect={() => {
                      close();
                      runQuickAction(action);
                    }}
                  >
                    <Icon className="size-4" stroke={1.75} />
                    <span>{action.label}</span>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </>
        )}
      </CommandList>
    </CommandDialog>
  );
}
