import { Suspense } from "react";
import { SupportPage } from "@/features/support/components/support-page";
import { routeMetadata } from "@/lib/page-metadata";

export const metadata = routeMetadata("/support");

export default function Page() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-muted-foreground">Loading support…</div>}>
      <SupportPage />
    </Suspense>
  );
}
