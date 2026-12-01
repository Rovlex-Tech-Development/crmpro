import { RolesPage } from "@/features/roles/components/roles-page";
import { routeMetadata } from "@/lib/page-metadata";

export const metadata = routeMetadata("/settings/roles");

export default function Page() {
  return <RolesPage />;
}
