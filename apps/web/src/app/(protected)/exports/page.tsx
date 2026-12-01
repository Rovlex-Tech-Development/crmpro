import { ExportsPage } from "@/features/exports/components/exports-page";
import { routeMetadata } from "@/lib/page-metadata";

export const metadata = routeMetadata("/exports");

export default function Page() {
  return <ExportsPage />;
}
