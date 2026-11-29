/**
 * Unsent support replies are kept in localStorage so a reload doesn't lose
 * them. They hold what the operator typed, so they are removed when the
 * operator signs out or the session ends: the next person on a shared
 * computer must not find them.
 */
export const SUPPORT_DRAFT_KEY_PREFIX = "crmpro_admin_support_draft_";

export function supportDraftKey(conversationId: string): string {
  return `${SUPPORT_DRAFT_KEY_PREFIX}${conversationId}`;
}

export function clearSupportDrafts(): void {
  try {
    const keys: string[] = [];
    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index);
      if (key?.startsWith(SUPPORT_DRAFT_KEY_PREFIX)) keys.push(key);
    }
    for (const key of keys) localStorage.removeItem(key);
  } catch {
    // Storage can be unavailable (private mode); then nothing was stored.
  }
}
