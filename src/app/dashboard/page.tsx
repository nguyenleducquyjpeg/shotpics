import { redirect } from "next/navigation";
import {
  getPublicAppSettings,
  isAdminAuthenticated,
  isDatabaseConfigured,
  listAlbumsWithStats,
} from "@/lib/db";
import { DashboardClient } from "@/components/DashboardClient";
import { SetupGuideScreen } from "@/components/SetupGuideScreen";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  if (!isDatabaseConfigured()) {
    return <SetupGuideScreen />;
  }
  if (!(await isAdminAuthenticated())) {
    redirect("/");
  }

  const [albums, settings] = await Promise.all([
    listAlbumsWithStats(),
    getPublicAppSettings(),
  ]);

  return (
    <DashboardClient
      initialAlbums={albums}
      studioName={settings.studio_name}
    />
  );
}
