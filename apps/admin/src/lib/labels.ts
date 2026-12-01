/**
 * Labels for codes that reach the screen (roles, job statuses, health
 * states). Never print an enum: "SUPER_ADMIN" → "Super admin".
 */

const LABELS: Record<string, string> = {
  // Admin roles
  SUPER_ADMIN: "Super admin",
  SUPPORT: "Support",
  // Import / export jobs
  PENDING: "Queued",
  PROCESSING: "Processing",
  COMPLETED: "Completed",
  FAILED: "Failed",
  PARTIAL_SUCCESS: "Partly imported",
  // Health checks
  ok: "OK",
  up: "Up",
  down: "Down",
  degraded: "Degraded",
  not_configured: "Not configured",
};

/** "SUPER_ADMIN" → "Super admin", "PARTIAL_SUCCESS" → "Partly imported". */
export function formatCode(value: string): string {
  return LABELS[value] ?? humanizeCode(value);
}

/**
 * Role names are free text, but the seeded ones are codes. Codes become
 * labels; names someone typed ("Finance team") stay as they are.
 */
export function formatRoleName(name: string): string {
  return /^[A-Z0-9_]+$/.test(name) ? formatCode(name) : name;
}

/** Sentence case from SNAKE_CASE, kebab-case or camelCase. */
export function humanizeCode(value: string): string {
  return value
    .replace(/[_-]+/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .toLowerCase()
    .replace(/^\w/, (char) => char.toUpperCase());
}
