"use client";

import type { ReactNode } from "react";
import { Toaster } from "@crmpro/ui/sonner";
import { TooltipProvider } from "@crmpro/ui/tooltip";
import { AuthProvider } from "@/providers/auth-provider";
import { QueryProvider } from "@/providers/query-provider";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useRealtimeStream } from "@/hooks/use-realtime";

import { useTabBadge } from "@/hooks/use-tab-badge";

function RealtimeStreamInit() {
  useRealtimeStream();
  useTabBadge();
  return null;
}

/**
 * Toasts sit at the top on wider screens and at the bottom on phones, where
 * the top is the open sheet's title (the lead name) the toast is about.
 */
function AppToaster() {
  const isPhone = useMediaQuery("(max-width: 639px)");
  return <Toaster position={isPhone ? "bottom-center" : "top-center"} />;
}

/**
 * Root provider tree for the application.
 *
 * Theme switching is handled at the document level in the topbar.
 */
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <QueryProvider>
      <AuthProvider>
        <TooltipProvider delayDuration={200}>
          {children}
          <AppToaster />
          <RealtimeStreamInit />
        </TooltipProvider>
      </AuthProvider>
    </QueryProvider>
  );
}
