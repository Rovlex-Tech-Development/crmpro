/**
 * Socket.IO rooms and events. Both APIs share one Redis adapter, so these
 * names are a contract between four apps: the tenant API and web, the admin
 * API and admin. A name changed in one place only would break delivery
 * silently, hence one definition here.
 */

export const REALTIME_EVENTS = {
  /** Data-free hint: refetch an entity. Payload `{ entity, ...ids }`. */
  INVALIDATE: 'invalidate',
  /** Typing indicator in support conversations. */
  TYPING: 'typing',
} as const;

export type RealtimeEvent =
  (typeof REALTIME_EVENTS)[keyof typeof REALTIME_EVENTS];

/** Every platform admin's socket joins this room. */
export const ADMIN_BROADCAST_ROOM = 'admin-broadcast';

/** One workspace user's sockets (tenant API). */
export function userRoom(userId: string): string {
  return `user:${userId}`;
}

/** Every socket of one workspace (tenant API); data-free hints only. */
export function tenantRoom(tenantId: string): string {
  return `tenant:${tenantId}`;
}

/** One platform admin's sockets (admin API). */
export function adminRoom(adminId: string): string {
  return `admin:${adminId}`;
}
