import { DevelopersPage } from "@/features/developers/components/developers-page";
import { routeMetadata } from "@/lib/page-metadata";

export const metadata = routeMetadata("/developers");

export default function Page() {
  return <DevelopersPage />;
}
