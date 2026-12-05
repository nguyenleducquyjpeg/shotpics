import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  getAlbumPhotos,
  getAlbumWithStatsBySlug,
  getSetting,
} from "@/lib/db";
import { PortfolioAlbumView } from "@/components/PortfolioAlbumView";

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
  if (!album || album.is_public_portfolio !== 1) {
    return { title: `Portfolio — ${studio}` };
  }
  return {
    title: `${album.title} — ${studio}`,
    description: `Bộ ảnh ${album.title} thực hiện bởi ${studio}`,
  };
}

export default async function PublicPortfolioAlbumPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const album = await getAlbumWithStatsBySlug(slug);
  if (!album || album.is_public_portfolio !== 1) {
    notFound();
  }

  const [photos, studioRaw] = await Promise.all([
    getAlbumPhotos(album.id),
    getSetting("studio_name"),
  ]);

  // Strip private client selection flags before serializing to public Portfolio
  const publicPhotos = photos.map((p) => ({
    ...p,
    is_hearted: 0,
    hearted_at: null,
    size_bytes: 0,
  }));

  return (
    <PortfolioAlbumView
      studioName={studioRaw || "Quy Studio"}
      albumTitle={album.title}
      photos={publicPhotos}
    />
  );
}
