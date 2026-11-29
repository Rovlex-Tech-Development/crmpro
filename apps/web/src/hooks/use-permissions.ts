"use client";

import { useCallback } from "react";
import { useAuthStore } from "@/stores/auth-store";
import type { NavRoute } from "@/config/routes";
import type { PermissionKey } from "@crmpro/shared/auth";

/**
 * Permission checks for UI gating.
 *
 * Permissions (not role names) drive access — roles are dynamic per tenant.
 * Keys are typed: a misspelt or removed permission fails the typecheck.
 */
export function usePermissions() {
  const permissions = useAuthStore((state) => state.permissions);
  const status = useAuthStore((state) => state.status);

  const can = useCallback(
    (permission: PermissionKey) => {
      if (status !== "authenticated") {
        return false;
      }
      return permissions.has(permission);
    },
    [permissions, status],
  );

  const canAny = useCallback(
    (required: readonly PermissionKey[]) => required.some((permission) => can(permission)),
    [can],
  );

  const canAll = useCallback(
    (required: readonly PermissionKey[]) => required.every((permission) => can(permission)),
    [can],
  );

  const canAccessRoute = useCallback(
    (route: Pick<NavRoute, "requiredPermissions">) =>
      route.requiredPermissions.length === 0 ||
      canAll(route.requiredPermissions),
    [canAll],
  );

  return {
    can,
    canAny,
    canAll,
    canAccessRoute,
  };
}
