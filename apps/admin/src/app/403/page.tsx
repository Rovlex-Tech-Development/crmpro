"use client";

import { ProductLogo } from "@/components/brand/product-logo";
import { AppShell } from "@/components/layout/app-shell";
import { ForbiddenContent } from "@/components/layout/forbidden-content";
import { AuthSplash } from "@/features/auth/components/auth-splash";
import { useAuthStore } from "@/stores/auth-store";

/**
 * Direct visits to /403. Signed-in admins keep the sidebar; signed-out
 * visitors get the sign-in card layout with a "Sign in" action.
 */
export default function ForbiddenPage() {
  const status = useAuthStore((state) => state.status);

  if (status === "bootstrapping") {
    return <AuthSplash />;
  }

  if (status === "authenticated") {
    return (
      <AppShell>
        <ForbiddenContent signedIn />
      </AppShell>
    );
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-muted/30 p-4">
      <div className="flex w-full max-w-[400px] flex-col rounded-xl border bg-card p-8 shadow-sm">
        <ProductLogo className="text-2xl" />
        <ForbiddenContent signedIn={false} />
      </div>
    </div>
  );
}
