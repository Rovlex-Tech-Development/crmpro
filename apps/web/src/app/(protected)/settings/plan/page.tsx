import { PlanUsagePage } from "@/features/organization/components/plan-usage-page";
import { routeMetadata } from "@/lib/page-metadata";

export const metadata = routeMetadata("/settings/plan");

export default function SettingsPlanPage() {
  return <PlanUsagePage />;
}
