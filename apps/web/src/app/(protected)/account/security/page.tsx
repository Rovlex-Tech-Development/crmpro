import { SettingsPageBody } from "@/components/crm/settings-shell";
import { ChangePasswordCard } from "@/features/account/components/change-password-card";
import { SessionsSettingsCard } from "@/features/account/components/sessions-settings-card";
import { routeMetadata } from "@/lib/page-metadata";

export const metadata = routeMetadata("/account/security");

export default function AccountSecurityPage() {
  return (
    <SettingsPageBody>
      <ChangePasswordCard />
      <SessionsSettingsCard />
    </SettingsPageBody>
  );
}
