import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import type { DealCatalogStats } from "@/features/deals/hooks";
import type { DealCatalogStat } from "@/features/deals/types";
import { formatCompactMoney, formatMoney, formatNumber } from "@/lib/format";

/**
 * "Deals" and "Revenue" columns for a catalog list (projects, developers):
 * all-time live deals and contracted revenue. `dealsHref` links the count to
 * the Deals page when the page can filter by that entry.
 */
export function catalogDealColumns<T>(
  stats: DealCatalogStats,
  statOf: (row: T) => DealCatalogStat | undefined,
  dealsHref?: (row: T) => string,
): ColumnDef<T>[] {
  return [
    {
      id: "deals",
      header: () => <span title="Reserved and contracted deals, all time">Deals</span>,
      cell: ({ row }) => {
        const deals = statOf(row.original)?.deals ?? 0;
        if (deals === 0) return <span className="text-muted-foreground">—</span>;
        return dealsHref ? (
          <Link
            href={dealsHref(row.original)}
            className="font-medium tabular-nums text-foreground transition-colors hover:text-primary"
            onClick={(event) => event.stopPropagation()}
          >
            {formatNumber(deals)}
          </Link>
        ) : (
          <span className="font-medium tabular-nums">{formatNumber(deals)}</span>
        );
      },
      meta: { align: "right" },
    },
    {
      id: "revenue",
      header: () => <span title="Contracted deals, all time">Revenue</span>,
      cell: ({ row }) => {
        const revenue = statOf(row.original)?.revenue ?? 0;
        if (revenue === 0) return <span className="text-muted-foreground">—</span>;
        return (
          <span className="tabular-nums" title={formatMoney(revenue, stats.currency)}>
            {formatCompactMoney(revenue, stats.currency)}
          </span>
        );
      },
      meta: { align: "right", hideBelow: "md" },
    },
  ];
}
