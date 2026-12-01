import { IntegrationsPage } from "@/features/api-keys/components/integrations-page";
import { routeMetadata } from "@/lib/page-metadata";

export const metadata = routeMetadata("/settings/integrations");

export default function IntegrationsRoutePage() {
  return <IntegrationsPage />;
}
