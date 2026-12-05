import { NextResponse } from "next/server";
import { isAdminAuthenticated, togglePhotoHeart } from "@/lib/db";
import { isSameOriginRequest } from "@/lib/auth";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  }

  const { id } = await context.params;
  try {
    const body = (await request.json()) as {
      photoId?: string;
      hearted?: boolean;
    };
    if (!body.photoId) {
      return NextResponse.json({ error: "Thiếu photoId." }, { status: 400 });
    }

    const result = await togglePhotoHeart({
      albumId: id,
      photoId: body.photoId,
      hearted: body.hearted,
      bypassLock: true,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.message }, { status: 400 });
    }

    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Yêu cầu không hợp lệ." },
      { status: 400 }
    );
  }
}
