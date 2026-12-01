"use client";

import Link from "next/link";
import { Button } from "@crmpro/ui/button";
import { ProductLogo } from "@/components/brand/product-logo";
import { AccessDenied } from "@/components/layout/access-denied";
import { AppShell } from "@/components/layout/app-shell";
import { AuthSplash } from "@/features/auth/components/auth-splash";
import { useAuthStore } from "@/stores/auth-store";

/**
 * /403: inside the app shell for signed-in users; signed-out visitors are
 * offered sign-in instead (they may simply have been signed out).
 */
export function ForbiddenView() {
  const status = useAuthStore((state) => state.status);

  if (status === "bootstrapping") return <AuthSplash />;

  if (status === "authenticated") {
    return (
      <AppShell>
        <AccessDenied />
      </AppShell>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-background px-4 text-center">
      <ProductLogo className="text-2xl" />
      <h1 className="mt-6 text-lg font-semibold tracking-tight">Sign in to continue</h1>
      <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
        This page is only for signed-in members of a workspace.
      </p>
      <Button asChild className="mt-5">
        <Link href="/login">Sign in</Link>
      </Button>
    </div>
  );
}
