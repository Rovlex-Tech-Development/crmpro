/** Signed download URL lifetime for completed export files. */
export const EXPORT_DOWNLOAD_URL_EXPIRY_SECONDS = 600; // 10 minutes

/**
 * Largest export in rows. The worker builds the whole file in the API's
 * memory, so an unbounded export could exhaust it; narrower filters (or
 * several exports) cover bigger workspaces.
 */
export const MAX_EXPORT_ROWS = 50_000;

/** Persist progress every N processed rows (plus final flush). */
export const EXPORT_PROGRESS_BATCH_SIZE = 500;

export const EXPORT_CSV_MIME_TYPE = 'text/csv';
export const EXPORT_XLSX_MIME_TYPE =
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
