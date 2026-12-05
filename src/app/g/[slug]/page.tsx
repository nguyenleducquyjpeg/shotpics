import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  getAlbumPhotos,
  getAlbumWithStatsBySlug,
  getSetting,
} from "@/lib/db";
import { ClientGalleryView } from "@/components/ClientGalleryView";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const [album, studioRaw] = await Promise.all([
    getAlbumWithStatsBySlug(slug),
    getSetting("studio_name"),
  ]);
  const studio = studioRaw || "Quy Studio";
  if (!album) {
    return { title: `Không tìm thấy album — ${studio}` };
  }
  return {
    title: `${album.title} — ${studio}`,
    description: `Xem và thả tim chọn ảnh trong album ${album.title}`,
    robots: {
      index: false,
      follow: false,
    },
  };
}

export default async function ClientGalleryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const album = await getAlbumWithStatsBySlug(slug);
  if (!album) {
    notFound();
  }

  const [photos, studioRaw] = await Promise.all([
    getAlbumPhotos(album.id),
    getSetting("studio_name"),
  ]);
  const studioName = studioRaw || "Quy Studio";

  return (
    <ClientGalleryView
      studioName={studioName}
      initialAlbum={{
        id: album.id,
        slug: album.slug,
        title: album.title,
        client_name: album.client_name,
        max_selections: album.max_selections,
        is_locked: album.is_locked,
        locked_at: album.locked_at,
        locked_by: album.locked_by,
        expires_at: album.expires_at,
        photo_count: album.photo_count,
        hearted_count: album.hearted_count,
        cover_photo: album.cover_photo,
      }}
      initialPhotos={photos}
    />
  );
}
