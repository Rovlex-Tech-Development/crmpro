import { LeadSourcesPage } from "@/features/lead-sources/components/lead-sources-page";
import { routeMetadata } from "@/lib/page-metadata";

export const metadata = routeMetadata("/settings/lead-sources");

export default function LeadSourcesRoutePage() {
  return <LeadSourcesPage />;
}
