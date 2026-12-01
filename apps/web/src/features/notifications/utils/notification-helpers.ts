import { AppIcons, type AppIcon } from "@/components/icons/app-icons";
import type {
  Notification,
  NotificationPriority,
  NotificationType,
} from "@/features/notifications/types";

/* ─── Look: one icon and colour per type ─────────────────────────────────── */

export type NotificationTone =
  | "danger"
  | "warning"
  | "success"
  | "info"
  | "primary"
  | "neutral";

interface NotificationVisual {
  icon: AppIcon;
  tone: NotificationTone;
}

/**
 * Each type gets its own icon and tone so the inbox can be scanned: red for
 * what is late or risky, amber for what is coming or earned, emerald for wins.
 */
export const NOTIFICATION_VISUALS: Record<NotificationType, NotificationVisual> = {
  LEAD_ASSIGNED: { icon: AppIcons.userPlus, tone: "primary" },
  LEAD_STAGE_CHANGED: { icon: AppIcons.stageChange, tone: "info" },
  LEAD_WON: { icon: AppIcons.trophy, tone: "success" },
  LEAD_LOST: { icon: AppIcons.circleX, tone: "neutral" },
  TASK_ASSIGNED: { icon: AppIcons.listCheck, tone: "primary" },
  TASK_DUE: { icon: AppIcons.hourglass, tone: "warning" },
  TASK_OVERDUE: { icon: AppIcons.alarm, tone: "danger" },
  TASK_COMPLETED: { icon: AppIcons.circleCheck, tone: "success" },
  ESCALATION: { icon: AppIcons.alertTriangle, tone: "warning" },
  REMINDER: { icon: AppIcons.clock, tone: "info" },
  PROJECT_UPDATE: { icon: AppIcons.projects, tone: "info" },
  ACHIEVEMENT: { icon: AppIcons.medal, tone: "warning" },
  SUPPORT_REPLY: { icon: AppIcons.messages, tone: "primary" },
  SECURITY: { icon: AppIcons.shieldAlert, tone: "danger" },
  IMPORT_COMPLETED: { icon: AppIcons.imports, tone: "neutral" },
  EXPORT_COMPLETED: { icon: AppIcons.exports, tone: "neutral" },
  FILE_DELETED: { icon: AppIcons.trash, tone: "neutral" },
  SYSTEM: { icon: AppIcons.notifications, tone: "neutral" },
};

export const NOTIFICATION_TONE_CLASSES: Record<NotificationTone, string> = {
  danger: "bg-destructive/10 text-destructive",
  warning: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  success: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  info: "bg-sky-500/10 text-sky-700 dark:text-sky-400",
  primary: "bg-primary/10 text-primary",
  neutral: "bg-muted text-muted-foreground",
};

export function getNotificationVisual(type: NotificationType): NotificationVisual {
  return NOTIFICATION_VISUALS[type] ?? { icon: AppIcons.notifications, tone: "neutral" };
}

/* ─── Priority ───────────────────────────────────────────────────────────── */

/** Labels for the priorities worth flagging; LOW and NORMAL show nothing. */
export const NOTIFICATION_PRIORITY_LABELS: Partial<Record<NotificationPriority, string>> = {
  HIGH: "High priority",
  CRITICAL: "Critical",
};

export const NOTIFICATION_PRIORITY_CLASSES: Partial<Record<NotificationPriority, string>> = {
  HIGH: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  CRITICAL: "bg-destructive/10 text-destructive",
};

/** Accent bar colour for unread HIGH / CRITICAL items. */
export const NOTIFICATION_PRIORITY_ACCENTS: Partial<Record<NotificationPriority, string>> = {
  HIGH: "before:bg-amber-500",
  CRITICAL: "before:bg-destructive",
};

/* ─── Copy ───────────────────────────────────────────────────────────────── */

/**
 * Notifications created before titles moved to sentence case (and demo
 * data) still carry the old Title Case titles; show them in sentence case.
 */
const LEGACY_TITLES: Record<string, string> = {
  "New Lead Assigned": "New lead assigned",
  "Import Completed": "Import completed",
  "Export Completed": "Export completed",
  "Lead Stage Changed": "Lead stage changed",
  "Lead Won": "Lead won",
  "Lead Lost": "Lead lost",
  "File Deleted": "File deleted",
  "Security Alert": "Security alert",
  "System Notification": "Notification",
};

export function getNotificationTitle(notification: Notification): string {
  return LEGACY_TITLES[notification.title] ?? notification.title;
}

/* ─── Where it leads ─────────────────────────────────────────────────────── */

export interface NotificationTarget {
  href: string;
  /** Specific action text, e.g. "Open lead". */
  label: string;
}

function metaString(
  metadata: Record<string, unknown>,
  key: string,
): string | null {
  const value = metadata[key];
  return typeof value === "string" && value.trim().length > 0
    ? value.trim()
    : null;
}

function leadTarget(leadId: string | null): NotificationTarget {
  return leadId
    ? { href: `/leads?id=${encodeURIComponent(leadId)}`, label: "Open lead" }
    : { href: "/leads", label: "Open leads" };
}

/** Where clicking the notification goes, and what to call that action. */
export function getNotificationTarget(notification: Notification): NotificationTarget | null {
  const leadId = metaString(notification.metadata, "leadId");
  const href = metaString(notification.metadata, "href");
  const conversationId = metaString(notification.metadata, "conversationId");

  switch (notification.type) {
    case "LEAD_ASSIGNED":
    case "LEAD_STAGE_CHANGED":
    case "LEAD_WON":
    case "LEAD_LOST":
    case "TASK_ASSIGNED":
    case "TASK_DUE":
    case "TASK_OVERDUE":
    case "TASK_COMPLETED":
      return leadTarget(leadId);
    case "IMPORT_COMPLETED":
      return { href: "/imports", label: "View imports" };
    case "EXPORT_COMPLETED":
      return { href: "/exports", label: "View exports" };
    case "FILE_DELETED":
      return { href: "/files", label: "Open files" };
    case "SECURITY":
      return { href: "/account/security", label: "Review security" };
    case "REMINDER":
      return { href: "/leads", label: "Open leads" };
    case "SUPPORT_REPLY":
      return {
        href:
          href ??
          (conversationId
            ? `/support?id=${encodeURIComponent(conversationId)}`
            : "/support"),
        label: "Open conversation",
      };
    case "ESCALATION": {
      // SLA misses, overdue contracts, nudges, leads waiting for an owner.
      if (href) return { href, label: "Review" };
      if (leadId) return leadTarget(leadId);
      return metaString(notification.metadata, "kind") === "leads_unassigned"
        ? { href: "/leads?unassigned=true", label: "Assign leads" }
        : { href: "/today", label: "Open Today" };
    }
    case "PROJECT_UPDATE": {
      const projectId = metaString(notification.metadata, "projectId");
      return {
        href: href ?? (projectId ? `/projects?id=${encodeURIComponent(projectId)}` : "/projects"),
        label: "Open project",
      };
    }
    case "ACHIEVEMENT":
      return { href: "/performance", label: "View badges" };
    case "SYSTEM":
    default:
      return href ? { href, label: "Open" } : null;
  }
}

export function isNotificationUnread(notification: Notification): boolean {
  return notification.status === "UNREAD";
}
