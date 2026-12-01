import { Suspense } from "react";
import { LeadsPage } from "@/features/leads/components/leads-page";
import { LeadsSkeleton } from "@/features/leads/components/leads-skeleton";
import { routeMetadata } from "@/lib/page-metadata";

export const metadata = routeMetadata("/leads");

export default function LeadsRoutePage() {
  return (
    <Suspense fallback={<LeadsSkeleton />}>
      <LeadsPage />
    </Suspense>
  );
}
