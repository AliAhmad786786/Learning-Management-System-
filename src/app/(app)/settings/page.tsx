import { requireUser } from "@/lib/auth";
import { getSettingsData } from "@/lib/admin-data";
import SettingsClient from "@/components/settings-client";
import { PageHeader } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const user = await requireUser();
  const profile = await getSettingsData(user);
  return (
    <div>
      <PageHeader title="Settings" description="Manage your profile, security and account preferences." />
      <SettingsClient user={user} profile={profile} />
    </div>
  );
}
