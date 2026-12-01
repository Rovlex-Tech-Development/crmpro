import { PipelinesPage } from "@/features/pipelines/components/pipelines-page";
import { routeMetadata } from "@/lib/page-metadata";

export const metadata = routeMetadata("/settings/pipelines");

export default function Page() {
  return <PipelinesPage />;
}
