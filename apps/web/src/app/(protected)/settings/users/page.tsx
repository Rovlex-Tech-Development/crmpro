import { UsersPage } from "@/features/users/components/users-page";
import { routeMetadata } from "@/lib/page-metadata";

export const metadata = routeMetadata("/settings/users");

export default function Page() {
  return <UsersPage />;
}
