import type { PermissionKey } from "@crmpro/shared/auth";
import { AppIcons, type AppIcon } from "@/components/icons/app-icons";

/**
 * Config-driven "New" quick actions for the topbar.
 * Permission-aware; consumed by the QuickActions button / menu. With one
 * permitted action the topbar shows a plain button; with more, a menu.
 */
export interface QuickAction {
  label: string;
  /** The page the action lives on. */
  href: string;
  icon: AppIcon;
  requiredPermissions: PermissionKey[];
  /**
   * Opens that page's create dialog instead of only navigating: the dialog
   * opens in place when already on `href`, or right after navigating there.
   */
  dialog?: "create-lead";
}

export const quickActions: QuickAction[] = [
  {
    label: "New lead",
    href: "/leads",
    icon: AppIcons.leads,
    requiredPermissions: ["lead.create"],
    dialog: "create-lead",
  },
  {
    label: "New project",
    href: "/projects",
    icon: AppIcons.projects,
    requiredPermissions: ["project.create"],
  },
  {
    label: "Import CSV",
    href: "/imports",
    icon: AppIcons.imports,
    requiredPermissions: ["import-job.create"],
  },
  {
    label: "New user",
    href: "/settings/users",
    icon: AppIcons.users,
    requiredPermissions: ["user.create"],
  },
];
