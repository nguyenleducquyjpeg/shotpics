import { NextResponse } from "next/server";
import {
  getAlbumPhotos,
  getAlbumWithStatsById,
  getDriveApiKey,
  isAdminAuthenticated,
  syncAlbumPhotos,
} from "@/lib/db";
import { fetchDriveFolderImages } from "@/lib/google-drive";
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
  const album = await getAlbumWithStatsById(id);
  if (!album) {
    return NextResponse.json(
      { error: "Không tìm thấy album." },
      { status: 404 }
    );
  }

  if (album.source === "demo") {
    return NextResponse.json(
      { error: "Album mẫu không liên kết với Google Drive thật." },
      { status: 400 }
    );
  }

  try {
    const apiKey = await getDriveApiKey();
    const fetched = await fetchDriveFolderImages(album.drive_folder_id, apiKey);
    const syncStats = await syncAlbumPhotos(album.id, fetched.photos, "original");

    let editedSync: {
      added: number;
      updated: number;
      removed: number;
      total: number;
      method: "api" | "public_scrape";
      warning?: string;
    } | null = null;
    let editedError: string | null = null;

    // Also refresh the attached "Ảnh đã chỉnh" folder so 1-click "Cập nhật" always updates both tabs
    if (album.edited_folder_id) {
      try {
        const fetchedEdited = await fetchDriveFolderImages(
          album.edited_folder_id,
          apiKey
        );
        const editedStats = await syncAlbumPhotos(
          album.id,
          fetchedEdited.photos,
          "edited"
        );
        editedSync = {
          ...editedStats,
          method: fetchedEdited.method,
          warning: fetchedEdited.warning,
        };
      } catch (err) {
        editedError =
          err instanceof Error
            ? err.message
            : "Không thể đồng bộ thư mục Ảnh đã chỉnh.";
      }
    }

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
      editedSync,
      editedError,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Đồng bộ Google Drive thất bại.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
