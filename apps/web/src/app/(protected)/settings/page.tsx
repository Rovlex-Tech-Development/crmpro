import { routeMetadata } from "@/lib/page-metadata";
import { SettingsGeneralRoute } from "./settings-general-route";

export const metadata = routeMetadata("/settings");

export default function SettingsGeneralPage() {
  return <SettingsGeneralRoute />;
}
