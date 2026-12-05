import { NextResponse } from "next/server";
import { getAlbumWithStatsBySlug, togglePhotoHeart } from "@/lib/db";

export async function POST(
  request: Request,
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

  try {
    const body = (await request.json()) as {
      photoId?: string;
      hearted?: boolean;
    };
    if (!body.photoId) {
      return NextResponse.json({ error: "Thiếu photoId." }, { status: 400 });
    }

    const result = await togglePhotoHeart({
      albumId: album.id,
      photoId: body.photoId,
      hearted: body.hearted,
      bypassLock: false,
    });

    if (!result.ok) {
      const status =
        result.code === "NOT_FOUND"
          ? 404
          : result.code === "LOCKED"
            ? 423
            : 409;
      return NextResponse.json(
        {
          error: result.message,
          code: result.code,
          hearted_count: result.hearted_count,
          max_selections: result.max_selections,
        },
        { status }
      );
    }

    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Yêu cầu không hợp lệ." },
      { status: 400 }
    );
  }
}
