import { NotificationsPage } from "@/features/notifications/components/notifications-page";
import { routeMetadata } from "@/lib/page-metadata";

export const metadata = routeMetadata("/notifications");

export default function Page() {
  return <NotificationsPage />;
}
