"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AccessDenied } from "@/components/layout/access-denied";
import { AppShell } from "@/components/layout/app-shell";
import { findRouteByPath } from "@/config/routes";
import { AuthSplash } from "@/features/auth/components/auth-splash";
import { usePermissions } from "@/hooks/use-permissions";
import { useAuthStore } from "@/stores/auth-store";

export function ProtectedLayoutClient({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const status = useAuthStore((state) => state.status);
  const { canAccessRoute } = usePermissions();

  // A typed URL must not bypass what the sidebar hides. Routes missing from the
  // config are not gated here; the API still enforces permissions on every call.
  const route =
    status === "authenticated" ? findRouteByPath(pathname) : undefined;
  const denied = route ? !canAccessRoute(route) : false;

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login");
    }
  }, [router, status]);

  if (status === "bootstrapping") {
    return <AuthSplash />;
  }

  if (status === "unauthenticated") {
    return <AuthSplash message="Redirecting to sign in..." />;
  }

  // No access: say so inside the shell, at the same URL, instead of
  // leaving the app for a bare error page.
  return <AppShell>{denied ? <AccessDenied /> : children}</AppShell>;
}
