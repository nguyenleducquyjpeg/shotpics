import { NextResponse } from "next/server";
import {
  DEFAULT_STUDIO_NAME,
  getAlbumPhotos,
  getAlbumWithStatsBySlug,
  getSetting,
} from "@/lib/db";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const album = await getAlbumWithStatsBySlug(slug);
  if (!album) {
    return NextResponse.json(
      { error: "Không tìm thấy album này hoặc đường dẫn đã hết hạn." },
      { status: 404 }
    );
  }

  const [photos, studioName] = await Promise.all([
    getAlbumPhotos(album.id),
    getSetting("studio_name"),
  ]);

  return NextResponse.json({
    studio_name: studioName || DEFAULT_STUDIO_NAME,
    album: {
      id: album.id,
      slug: album.slug,
      title: album.title,
      client_name: album.client_name,
      max_selections: album.max_selections,
      is_locked: album.is_locked,
      locked_at: album.locked_at,
      locked_by: album.locked_by,
      expires_at: album.expires_at,
      allow_download: album.allow_download,
      workflow_status: album.workflow_status,
      photo_count: album.photo_count,
      edited_count: album.edited_count,
      hearted_count: album.hearted_count,
      cover_photo: album.cover_photo,
    },
    photos,
  });
}
