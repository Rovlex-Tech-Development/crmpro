"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@crmpro/ui/button";
import { AppIcons } from "@/components/icons/app-icons";
import { findRouteByPath, getRoute } from "@/config/routes";
import { usePermissions } from "@/hooks/use-permissions";
import { getHomeRoute } from "@/lib/home-route";

/**
 * "No access" for a signed-in user, shown inside the app shell so the
 * sidebar and header stay. Offers the user's home page (Today or the
 * dashboard, whichever they can open).
 */
export function AccessDenied() {
  const pathname = usePathname();
  const { canAccessRoute } = usePermissions();
  const page = pathname === "/403" ? undefined : findRouteByPath(pathname);

  const preferred = getRoute(getHomeRoute());
  // The dashboard needs no permission, so it is always a way out.
  const home = preferred && canAccessRoute(preferred) ? preferred : getRoute("/dashboard");

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-16 text-center">
      <span className="flex size-11 items-center justify-center rounded-xl bg-muted text-muted-foreground">
        <AppIcons.lock className="size-5" />
      </span>
      <h1 className="mt-4 text-lg font-semibold tracking-tight">
        {page ? `${page.label} isn't part of your role` : "This page isn't part of your role"}
      </h1>
      <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
        If you need it for your work, ask your workspace owner or manager to give your role access.
      </p>
      {home ? (
        <Button asChild className="mt-5">
          <Link href={home.href}>Go to {home.label}</Link>
        </Button>
      ) : null}
    </div>
  );
}
