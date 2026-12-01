"use client";

import { useEffect } from "react";
import { useUnreadNotificationsCount } from "@/features/notifications/hooks";
import { useSupportUnreadCount } from "@/features/support/hooks";

const COUNT_PREFIX = /^\(\d+\)\s*/;

/**
 * Prefixes the tab title with the unread count: "(3) Leads · Nomow". Pages
 * set their own titles (Next.js metadata) and change them on navigation, so
 * the prefix is re-applied whenever the title changes, not captured once.
 */
export function useTabBadge() {
  const { data: notificationsCount = 0 } = useUnreadNotificationsCount();
  const { data: supportCount = 0 } = useSupportUnreadCount();
  const totalUnread = notificationsCount + supportCount;

  useEffect(() => {
    const apply = () => {
      const base = document.title.replace(COUNT_PREFIX, "");
      const next = totalUnread > 0 ? `(${totalUnread}) ${base}` : base;
      // Only write on a real change, so our own write doesn't loop.
      if (document.title !== next) document.title = next;
    };
    apply();
    const observer = new MutationObserver(apply);
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [totalUnread]);
}
