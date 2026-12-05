import { NextResponse } from "next/server";
import { getAlbumWithStatsBySlug, lockAlbumByClient } from "@/lib/db";

export async function POST(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const album = await getAlbumWithStatsBySlug(slug);
  if (!album) {
    return NextResponse.json(
      { error: "Không tìm thấy album." },
      { status: 404 }
    );
  }

  if (album.is_locked === 1) {
    return NextResponse.json({
      ok: true,
      album,
    });
  }

  if (album.hearted_count === 0) {
    return NextResponse.json(
      { error: "Bạn chưa thả tim ảnh nào. Hãy chọn ít nhất 1 ảnh trước khi chốt!" },
      { status: 400 }
    );
  }

  await lockAlbumByClient(album.id);
  const updated = await getAlbumWithStatsBySlug(slug);
  return NextResponse.json({
    ok: true,
    album: updated,
  });
}
