import { redirect } from "next/navigation";
import {
  getPublicAppSettings,
  isAdminAuthenticated,
  listAlbumsWithStats,
} from "@/lib/db";
import { DashboardClient } from "@/components/DashboardClient";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  if (!(await isAdminAuthenticated())) {
    redirect("/login");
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
