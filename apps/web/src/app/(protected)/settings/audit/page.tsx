import { AuditPage } from "@/features/audit/components/audit-page";
import { routeMetadata } from "@/lib/page-metadata";

export const metadata = routeMetadata("/settings/audit");

export default function Page() {
  return <AuditPage />;
}
