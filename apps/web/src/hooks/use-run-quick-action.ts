"use client";

import { usePathname, useRouter } from "next/navigation";
import type { QuickAction } from "@/config/quick-actions";
import { useLeadUiStore } from "@/features/leads/stores/lead-ui-store";

/**
 * Runs a quick action from the topbar or the command palette: opens its
 * create dialog, or goes to its page.
 */
export function useRunQuickAction() {
  const router = useRouter();
  const pathname = usePathname();
  const openCreateLead = useLeadUiStore((state) => state.openCreateDialog);

  return (action: QuickAction) => {
    if (action.dialog === "create-lead") {
      // The leads page hosts the dialog (and the new lead's drawer after
      // saving): it opens here, or as soon as that page mounts.
      openCreateLead();
    }
    if (pathname !== action.href) router.push(action.href);
  };
}
