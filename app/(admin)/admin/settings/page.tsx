import { requireRolePage } from "@/lib/admin-auth";
import SettingsPage from "@/components/admin/settings/SettingsClient";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  await requireRolePage("OWNER");
  return <SettingsPage />;
}
