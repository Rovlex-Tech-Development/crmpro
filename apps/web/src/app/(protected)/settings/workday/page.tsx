import { WorkdaySettingsPage } from "@/features/organization/components/workday-settings-page";
import { routeMetadata } from "@/lib/page-metadata";

export const metadata = routeMetadata("/settings/workday");

export default function WorkdaySettingsRoutePage() {
  return <WorkdaySettingsPage />;
}
