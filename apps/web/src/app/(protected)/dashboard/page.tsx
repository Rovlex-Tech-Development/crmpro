import { DashboardV2Page } from "@/features/dashboard/v2/components/dashboard-v2-page";
import { routeMetadata } from "@/lib/page-metadata";

export const metadata = routeMetadata("/dashboard");

export default function Page() {
  return <DashboardV2Page />;
}
