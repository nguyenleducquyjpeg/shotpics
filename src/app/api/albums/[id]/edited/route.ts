import { NextResponse } from "next/server";
import {
  clearAlbumEditedPhotos,
  getAlbumPhotos,
  getAlbumWithStatsById,
  getDriveApiKey,
  isAdminAuthenticated,
  syncAlbumPhotos,
  updateAlbumEditedFolder,
} from "@/lib/db";
import { isSameOriginRequest } from "@/lib/auth";
import {
  extractDriveFolderId,
  fetchDriveFolderImages,
} from "@/lib/google-drive";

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
  const album = await getAlbumWithStatsById(id);
  if (!album) {
    return NextResponse.json(
      { error: "Không tìm thấy album." },
      { status: 404 }
    );
  }

  try {
    const body = (await request.json().catch(() => ({}))) as {
      edited_folder_url?: string;
      mark_delivered?: boolean;
    };

    const folderUrl = (
      body.edited_folder_url ??
      album.edited_folder_url ??
      ""
    ).trim();
    const folderId = extractDriveFolderId(folderUrl);

    if (!folderId) {
      return NextResponse.json(
        {
          error:
            "Link thư mục Ảnh đã chỉnh không hợp lệ. Vui lòng dán link thư mục Google Drive (https://drive.google.com/drive/folders/...).",
        },
        { status: 400 }
      );
    }

    if (folderId === album.drive_folder_id) {
      return NextResponse.json(
        {
          error:
            "Thư mục Ảnh đã chỉnh không được trùng với thư mục Ảnh gốc. Hãy tạo 1 thư mục riêng trên Drive cho ảnh đã retouch.",
        },
        { status: 400 }
      );
    }

    const apiKey = await getDriveApiKey();
    const fetched = await fetchDriveFolderImages(folderId, apiKey);

    await updateAlbumEditedFolder(
      album.id,
      folderUrl,
      folderId,
      body.mark_delivered !== false
    );
    const syncStats = await syncAlbumPhotos(album.id, fetched.photos, "edited");

    const [updatedAlbum, photos] = await Promise.all([
      getAlbumWithStatsById(album.id),
      getAlbumPhotos(album.id),
    ]);

    return NextResponse.json({
      album: updatedAlbum,
      photos,
      sync: {
        ...syncStats,
        method: fetched.method,
        warning: fetched.warning,
      },
    });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Không thể đồng bộ thư mục Ảnh đã chỉnh từ Google Drive.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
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
  const album = await getAlbumWithStatsById(id);
  if (!album) {
    return NextResponse.json(
      { error: "Không tìm thấy album." },
      { status: 404 }
    );
  }

  await clearAlbumEditedPhotos(album.id);
  const [updatedAlbum, photos] = await Promise.all([
    getAlbumWithStatsById(album.id),
    getAlbumPhotos(album.id),
  ]);

  return NextResponse.json({
    ok: true,
    album: updatedAlbum,
    photos,
  });
}
