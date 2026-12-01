import { MarketingSpendPage } from "@/features/source-spend/components/marketing-spend-page";
import { routeMetadata } from "@/lib/page-metadata";

export const metadata = routeMetadata("/marketing-spend");

export default function MarketingSpendRoutePage() {
  return <MarketingSpendPage />;
}
