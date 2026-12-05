import { redirect } from "next/navigation";
import { getPublicAppSettings, isAdminAuthenticated } from "@/lib/db";
import { SettingsClient } from "@/components/SettingsClient";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  if (!(await isAdminAuthenticated())) {
    redirect("/login");
  }
  const settings = await getPublicAppSettings();
  return <SettingsClient initialSettings={settings} />;
}
