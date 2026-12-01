import { TargetsPage } from "@/features/targets/components/targets-page";
import { routeMetadata } from "@/lib/page-metadata";

export const metadata = routeMetadata("/targets");

export default function TargetsRoutePage() {
  return <TargetsPage />;
}
