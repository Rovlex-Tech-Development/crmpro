import { PerformancePage } from "@/features/performance/components/performance-page";
import { routeMetadata } from "@/lib/page-metadata";

export const metadata = routeMetadata("/performance");

export default function PerformanceRoutePage() {
  return <PerformancePage />;
}
