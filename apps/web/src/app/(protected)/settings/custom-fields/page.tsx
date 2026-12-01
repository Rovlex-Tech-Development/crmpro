import { CustomFieldsSettingsPage } from "@/features/custom-fields/components/custom-fields-settings-page";
import { routeMetadata } from "@/lib/page-metadata";

export const metadata = routeMetadata("/settings/custom-fields");

export default function CustomFieldsRoutePage() {
  return <CustomFieldsSettingsPage />;
}
