import { TeamsPage } from "@/features/teams/components/teams-page";
import { routeMetadata } from "@/lib/page-metadata";

export const metadata = routeMetadata("/settings/teams");

export default function TeamsRoutePage() {
  return <TeamsPage />;
}
