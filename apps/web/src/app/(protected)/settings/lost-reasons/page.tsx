import { LostReasonsPage } from "@/features/lost-reasons/components/lost-reasons-page";
import { routeMetadata } from "@/lib/page-metadata";

export const metadata = routeMetadata("/settings/lost-reasons");

export default function LostReasonsRoutePage() {
  return <LostReasonsPage />;
}
