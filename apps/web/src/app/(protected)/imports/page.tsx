import { ImportsPage } from "@/features/imports/components/imports-page";
import { routeMetadata } from "@/lib/page-metadata";

export const metadata = routeMetadata("/imports");

export default function Page() {
  return <ImportsPage />;
}
