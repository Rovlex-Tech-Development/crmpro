"use client";

import Link from "next/link";
import { IconArrowsSort, IconDots } from "@tabler/icons-react";
import { AppIcons } from "@/components/icons/app-icons";
import { Button } from "@crmpro/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@crmpro/ui/dropdown-menu";
import { Input } from "@crmpro/ui/input";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  appliesOpenLeadsDefault,
  countActiveLeadFilters,
} from "@/features/leads/utils/lead-filters";
import { useLeadQuickCounts } from "@/features/leads/hooks";
import {
  type LeadsSortField,
  type LeadsTableFilters,
  useLeadsTableStore,
} from "@/features/leads/stores/leads-table-store";
import { useLeadUiStore } from "@/features/leads/stores/lead-ui-store";
import type { LeadQuickCounts } from "@/features/leads/types";
import { usePermissions } from "@/hooks/use-permissions";
import { LEAD_SCOPE_LABELS, useLeadScope } from "@/hooks/use-lead-scope";
import { LeadsFiltersSheet } from "./leads-filters-sheet";
import { ActiveFilterBadges } from "./active-filter-badges";
import { LEAD_EXPORT_FORMATS, LeadsExportButton, useLeadsExport } from "./leads-export-button";

interface LeadsToolbarProps {
  search: string;
  onSearchChange: (value: string) => void;
  totalItems: number;
  filters: LeadsTableFilters;
  onFiltersChange: (filters: Partial<LeadsTableFilters>) => void;
  onClearFilters: () => void;
  isFetching?: boolean;
  /** Saved views, layout toggle and the table's Columns menu. */
  viewMenu?: React.ReactNode;
}

/** One-tap views a sales manager uses all day (workflow spec §3.5). */
const QUICK_CHIPS: Array<{
  id: string;
  label: string;
  /** Open leads in scope behind this chip (`GET /leads/quick-counts`). */
  countKey: keyof LeadQuickCounts;
  isActive: (filters: LeadsTableFilters) => boolean;
  on: Partial<LeadsTableFilters>;
  off: Partial<LeadsTableFilters>;
}> = [
  {
    id: "overdue",
    label: "Overdue",
    countKey: "overdue",
    isActive: (f) => f.nextStep === "overdue",
    on: { nextStep: "overdue" },
    off: { nextStep: undefined },
  },
  {
    id: "unassigned",
    label: "Unassigned",
    countKey: "unassigned",
    isActive: (f) => Boolean(f.unassignedOnly),
    on: { unassignedOnly: true, assignees: undefined },
    off: { unassignedOnly: undefined },
  },
  {
    id: "no-next-step",
    label: "No next step",
    countKey: "noNextStep",
    isActive: (f) => f.nextStep === "none",
    on: { nextStep: "none" },
    off: { nextStep: undefined },
  },
  {
    id: "never",
    label: "Never contacted",
    countKey: "neverContacted",
    isActive: (f) => f.lastContact === "never",
    on: { lastContact: "never", openOnly: true },
    off: { lastContact: undefined, openOnly: undefined },
  },
  {
    id: "hot",
    label: "Hot",
    countKey: "hot",
    isActive: (f) => f.heat?.length === 1 && f.heat[0] === "HOT",
    on: { heat: ["HOT"] },
    off: { heat: undefined },
  },
  {
    id: "stale",
    label: "Stale",
    countKey: "stale",
    isActive: (f) => Boolean(f.staleOnly),
    on: { staleOnly: true },
    off: { staleOnly: undefined },
  },
  {
    id: "stuck",
    label: "Stuck",
    countKey: "stuck",
    isActive: (f) => Boolean(f.stuck),
    on: { stuck: true },
    off: { stuck: undefined },
  },
];

const SORT_OPTIONS: Array<{
  key: string;
  label: string;
  sortBy: LeadsSortField;
  sortOrder: "asc" | "desc";
}> = [
  { key: "attention", label: "Needs attention", sortBy: "attention", sortOrder: "desc" },
  { key: "createdAt:desc", label: "Newest", sortBy: "createdAt", sortOrder: "desc" },
  { key: "createdAt:asc", label: "Oldest", sortBy: "createdAt", sortOrder: "asc" },
  { key: "nextTaskDueAt:asc", label: "Next step due", sortBy: "nextTaskDueAt", sortOrder: "asc" },
  { key: "updatedAt:desc", label: "Recently updated", sortBy: "updatedAt", sortOrder: "desc" },
  { key: "lastContactedAt:desc", label: "Recently contacted", sortBy: "lastContactedAt", sortOrder: "desc" },
  { key: "fullName:asc", label: "Name (A–Z)", sortBy: "fullName", sortOrder: "asc" },
];

function sortKey(sortBy: LeadsSortField, sortOrder: "asc" | "desc"): string {
  return sortBy === "attention" ? "attention" : `${sortBy}:${sortOrder}`;
}

export function LeadsToolbar({
  search,
  onSearchChange,
  totalItems,
  filters,
  onFiltersChange,
  onClearFilters,
  isFetching,
  viewMenu,
}: LeadsToolbarProps) {
  const openCreateDialog = useLeadUiStore((s) => s.openCreateDialog);
  const { can } = usePermissions();
  const leadScope = useLeadScope();
  const quickCounts = useLeadQuickCounts();
  const activeFilterCount = countActiveLeadFilters(filters);
  const openOnly = appliesOpenLeadsDefault(filters);

  return (
    <div className="space-y-3 border-b border-border/50 px-4 py-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[12rem] flex-1 sm:max-w-xs">
          <AppIcons.search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search name, email, phone..."
            className="h-8 border-transparent bg-muted/40 pl-8 text-xs shadow-none"
            aria-label="Search leads"
          />
        </div>

        <LeadsFiltersSheet
          filters={filters}
          onFiltersChange={onFiltersChange}
          onClearFilters={onClearFilters}
          activeCount={activeFilterCount}
        />

        {activeFilterCount > 0 || search.trim().length > 0 ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 px-2 text-xs"
            onClick={onClearFilters}
          >
            <AppIcons.close className="size-3.5" />
            Clear
          </Button>
        ) : null}

        <span
          className={cn(
            "text-xs tabular-nums text-muted-foreground",
            isFetching && "opacity-70",
          )}
        >
          {formatNumber(totalItems)} {openOnly ? "open leads" : "leads"}
        </span>
        {leadScope !== "all" ? (
          <span
            className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground"
            title="Leads assigned to other people are not visible to you."
          >
            <AppIcons.eye className="size-3" />
            {LEAD_SCOPE_LABELS[leadScope]}
          </span>
        ) : null}

        <div className="ml-auto flex flex-wrap items-center gap-2">
          {viewMenu}
          <LeadsSortMenu />
          {/* Transfer, Export and Import sit in "…" on phones so leads start higher. */}
          <div className="hidden items-center gap-2 md:flex">
            <LeadsManageButtons />
          </div>
          <LeadsManageOverflowMenu />
          {can("lead.create") ? (
            <Button size="sm" className="h-8" onClick={openCreateDialog}>
              <AppIcons.create className="size-3.5" />
              Add Lead
            </Button>
          ) : null}
        </div>
      </div>

      <div className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-0.5 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
        {QUICK_CHIPS.map((chip) => {
          const active = chip.isActive(filters);
          const count = quickCounts.data?.[chip.countKey];
          return (
            <button
              key={chip.id}
              type="button"
              aria-pressed={active}
              onClick={() => onFiltersChange(active ? chip.off : chip.on)}
              className={cn(
                "inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-[11px] font-medium transition-colors",
                active
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {chip.label}
              {count !== undefined ? (
                <span
                  className={cn(
                    "tabular-nums",
                    active ? "text-primary-foreground/80" : "text-foreground/70",
                  )}
                >
                  {formatNumber(count)}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      <ActiveFilterBadges
        filters={filters}
        onFiltersChange={onFiltersChange}
      />
    </div>
  );
}

/** Sort for the list and the phone cards (which have no column headers). */
function LeadsSortMenu() {
  const sortBy = useLeadsTableStore((s) => s.sortBy);
  const sortOrder = useLeadsTableStore((s) => s.sortOrder);
  const setSort = useLeadsTableStore((s) => s.setSort);
  const layout = useLeadsTableStore((s) => s.layout);
  const current = SORT_OPTIONS.find((option) => option.key === sortKey(sortBy, sortOrder));

  // The board orders each column by last update.
  if (layout === "board") return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 gap-1.5"
          aria-label={`Sort: ${current?.label ?? "by column"}`}
        >
          <IconArrowsSort className="size-3.5" />
          <span className="hidden sm:inline">{current?.label ?? "Sort"}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuLabel className="text-xs text-muted-foreground">Sort by</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={current?.key ?? ""}
          onValueChange={(key) => {
            const option = SORT_OPTIONS.find((item) => item.key === key);
            if (option) setSort(option.sortBy, option.sortOrder);
          }}
        >
          {SORT_OPTIONS.map((option) => (
            <DropdownMenuRadioItem key={option.key} value={option.key}>
              {option.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Transfer, Export and Import as buttons (tablet and desktop). */
function LeadsManageButtons() {
  const openTransferDialog = useLeadUiStore((s) => s.openTransferDialog);
  const { can } = usePermissions();

  return (
    <>
      {can("lead.assign") ? (
        <Button variant="outline" size="sm" className="h-8" onClick={openTransferDialog}>
          <AppIcons.stageChange className="size-3.5" />
          Transfer
        </Button>
      ) : null}
      <LeadsExportButton />
      {can("import-job.create") ? (
        <Button variant="outline" size="sm" className="h-8" asChild>
          <Link href="/imports">
            <AppIcons.upload className="size-3.5" />
            Import CSV
          </Link>
        </Button>
      ) : null}
    </>
  );
}

/** The same actions in one "…" menu on phones. */
function LeadsManageOverflowMenu() {
  const openTransferDialog = useLeadUiStore((s) => s.openTransferDialog);
  const { can } = usePermissions();
  const { canExport, start, isPending } = useLeadsExport();
  const canTransfer = can("lead.assign");
  const canImport = can("import-job.create");

  if (!canTransfer && !canExport && !canImport) return null;

  return (
    <div className="md:hidden">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 w-8 px-0"
            aria-label="More lead actions"
          >
            {isPending ? (
              <AppIcons.loader className="size-3.5 animate-spin" />
            ) : (
              <IconDots className="size-4" />
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          {canTransfer ? (
            <DropdownMenuItem onClick={openTransferDialog}>
              <AppIcons.stageChange className="size-3.5" />
              Transfer leads…
            </DropdownMenuItem>
          ) : null}
          {canImport ? (
            <DropdownMenuItem asChild>
              <Link href="/imports">
                <AppIcons.upload className="size-3.5" />
                Import CSV
              </Link>
            </DropdownMenuItem>
          ) : null}
          {canExport ? (
            <>
              {canTransfer || canImport ? <DropdownMenuSeparator /> : null}
              <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
                Export the leads shown
              </DropdownMenuLabel>
              {LEAD_EXPORT_FORMATS.map((format) => (
                <DropdownMenuItem
                  key={format.value}
                  disabled={isPending}
                  onClick={() => void start(format.value)}
                >
                  <AppIcons.download className="size-3.5" />
                  {format.label}
                </DropdownMenuItem>
              ))}
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
