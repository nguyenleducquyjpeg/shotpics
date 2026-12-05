import { notFound, redirect } from "next/navigation";
import {
  getAlbumPhotos,
  getAlbumWithStatsById,
  getPublicAppSettings,
  isAdminAuthenticated,
} from "@/lib/db";
import { AdminAlbumDetailClient } from "@/components/AdminAlbumDetailClient";

export const dynamic = "force-dynamic";

export default async function AdminAlbumDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  if (!(await isAdminAuthenticated())) {
    redirect("/login");
  }

  const { id } = await params;
  const album = await getAlbumWithStatsById(id);
  if (!album) {
    notFound();
  }

  const [photos, settings] = await Promise.all([
    getAlbumPhotos(id),
    getPublicAppSettings(),
  ]);

  return (
    <AdminAlbumDetailClient
      initialAlbum={album}
      initialPhotos={photos}
      studioName={settings.studio_name}
    />
  );
}
