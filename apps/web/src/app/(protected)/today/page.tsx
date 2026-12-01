import { TodayPage } from "@/features/today/components/today-page";
import { routeMetadata } from "@/lib/page-metadata";

export const metadata = routeMetadata("/today");

export default function TodayRoutePage() {
  return <TodayPage />;
}
