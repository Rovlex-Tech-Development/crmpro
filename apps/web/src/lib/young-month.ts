/**
 * The first days of a month hold almost no data, so month-to-date views
 * (dashboard, cost per result) open on a fuller window until this day.
 */
export const YOUNG_MONTH_LAST_DAY = 7;

/** True during the first YOUNG_MONTH_LAST_DAY days of `now`'s month. */
export function isYoungMonth(now: Date): boolean {
  return now.getDate() <= YOUNG_MONTH_LAST_DAY;
}
