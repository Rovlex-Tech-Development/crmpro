/**
 * Display and time formatting helpers. One money style across the app:
 * the amount, then the currency code, no decimals ("7,000 EGP", "751.1M EGP").
 * Dates leave the year out only inside the current year ("Nov 3",
 * "Nov 3, 2025").
 */

export function formatPercent(value: number): string {
  return `${value.toFixed(1)}%`;
}

export function formatHours(value: number | null | undefined): string {
  if (value === null || value === undefined) {
    return "—";
  }
  return `${value.toFixed(1)}h`;
}

export function formatDays(value: number | null | undefined): string {
  if (value === null || value === undefined) {
    return "—";
  }
  return `${value.toFixed(1)}d`;
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat(undefined, {
    maximumFractionDigits: 0,
  }).format(value);
}

const compactNumberFormat = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});
// Whole units: piastres are noise next to real-estate prices.
const moneyNumberFormat = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 0,
});

/** "4.5M", "120K", "950". */
export function formatCompactNumber(value: number): string {
  return compactNumberFormat.format(value);
}

/** "5,250,000 EGP", or "5.3M EGP" when compact. Never decimals for exact amounts. */
export function formatMoney(
  amount: number,
  currency = "EGP",
  options: { compact?: boolean } = {},
): string {
  const number = options.compact
    ? compactNumberFormat.format(amount)
    : moneyNumberFormat.format(amount);
  return `${number} ${currency}`;
}

/** Revenue ÷ spend: "119×", "2.5×", or "—" without spend. */
export function formatReturn(value: number | null): string {
  // No revenue yet reads as "—" like the revenue cell beside it, not "0×".
  if (value === null || value === 0) return "—";
  return `${value >= 10 ? Math.round(value) : value.toFixed(1).replace(/\.0$/, "")}×`;
}

/** "4.5M EGP" — dashboards, targets and lead budgets. */
export function formatCompactMoney(amount: number, currency: string): string {
  return formatMoney(amount, currency, { compact: true });
}

export function formatChartDate(date: string): string {
  const parsed = new Date(`${date}T00:00:00`);
  return parsed.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

/** "Nov 3", or "Nov 3, 2025" outside the current year. */
export function formatShortDate(value: string | Date, now: Date = new Date()): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    ...(date.getFullYear() !== now.getFullYear() ? { year: "numeric" } : {}),
  });
}

export function formatRelativeTime(isoDate: string): string {
  const date = new Date(isoDate);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);

  if (diffSec < 60) {
    return "Just now";
  }

  if (diffMin < 60) {
    return `${diffMin}m ago`;
  }

  if (diffHour < 24) {
    return `${diffHour}h ago`;
  }

  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);

  const startOfYesterday = new Date(startOfToday);
  startOfYesterday.setDate(startOfYesterday.getDate() - 1);

  if (date >= startOfYesterday && date < startOfToday) {
    return "Yesterday";
  }

  const diffDays = Math.floor(diffHour / 24);
  if (diffDays < 7) {
    return `${diffDays}d ago`;
  }

  return formatShortDate(date, now);
}

export function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}
