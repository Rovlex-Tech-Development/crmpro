import type { Notification } from "@/features/notifications/types";
import {
  getNotificationVisual,
  NOTIFICATION_PRIORITY_CLASSES,
  NOTIFICATION_PRIORITY_LABELS,
  NOTIFICATION_TONE_CLASSES,
} from "@/features/notifications/utils/notification-helpers";
import { cn } from "@/lib/utils";

/** The type's icon on its coloured tile; read items are dimmed. */
export function NotificationIcon({
  notification,
  unread,
  size = "md",
}: {
  notification: Notification;
  unread: boolean;
  size?: "sm" | "md";
}) {
  const { icon: Icon, tone } = getNotificationVisual(notification.type);
  return (
    <span
      aria-hidden
      className={cn(
        "mt-0.5 flex shrink-0 items-center justify-center rounded-lg",
        size === "sm" ? "size-7" : "size-9",
        NOTIFICATION_TONE_CLASSES[tone],
        !unread && "opacity-60",
      )}
    >
      <Icon className={size === "sm" ? "size-3.5" : "size-4"} stroke={size === "sm" ? 2 : 1.75} />
    </span>
  );
}

/** "High priority" / "Critical" chip; nothing for normal and low priority. */
export function NotificationPriorityChip({ notification }: { notification: Notification }) {
  const label = NOTIFICATION_PRIORITY_LABELS[notification.priority];
  if (!label) return null;
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full px-1.5 py-px text-[10px] font-semibold",
        NOTIFICATION_PRIORITY_CLASSES[notification.priority],
      )}
    >
      {label}
    </span>
  );
}
