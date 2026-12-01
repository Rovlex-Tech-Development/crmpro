import { SettingsPageBody } from "@/components/crm/settings-shell";
import { NotificationPreferencesCard } from "@/features/account/components/notification-preferences-card";
import { routeMetadata } from "@/lib/page-metadata";

export const metadata = routeMetadata("/account/notifications");

export default function AccountNotificationsPage() {
  return (
    <SettingsPageBody>
      <NotificationPreferencesCard />
    </SettingsPageBody>
  );
}
