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

  if (album.expires_at) {
    const expiryEnd = new Date(
      album.expires_at.length === 10
        ? `${album.expires_at}T23:59:59+07:00`
        : album.expires_at
    );
    if (!Number.isNaN(expiryEnd.getTime()) && Date.now() > expiryEnd.getTime()) {
      return NextResponse.json(
        { error: "Album này đã hết hạn chọn ảnh. Vui lòng liên hệ nhiếp ảnh gia." },
        { status: 423 }
      );
    }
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
