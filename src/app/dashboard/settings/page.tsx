import { redirect } from "next/navigation";
import {
  getOwnerSecretKey,
  getPublicAppSettings,
  isAdminAuthenticated,
} from "@/lib/db";
import { SettingsClient } from "@/components/SettingsClient";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  if (!(await isAdminAuthenticated())) {
    redirect("/");
  }
  const [settings, ownerSecretKey] = await Promise.all([
    getPublicAppSettings(),
    getOwnerSecretKey(),
  ]);
  return (
    <SettingsClient
      initialSettings={settings}
      ownerSecretKey={ownerSecretKey}
    />
  );
}
