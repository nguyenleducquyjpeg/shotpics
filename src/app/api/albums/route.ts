import { NextResponse } from "next/server";
import {
  createAlbumRecord,
  getAlbumWithStatsById,
  getDriveApiKey,
  isAdminAuthenticated,
  listAlbumsWithStats,
  syncAlbumPhotos,
} from "@/lib/db";
import {
  extractDriveFolderId,
  fetchDriveFolderImages,
} from "@/lib/google-drive";
import { DEMO_ALBUM_PRESET } from "@/lib/demo-data";
import { isSameOriginRequest } from "@/lib/auth";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  }
  const albums = await listAlbumsWithStats();
  return NextResponse.json({ albums });
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      mode?: "google_drive" | "demo";
      title?: string;
      client_name?: string;
      drive_folder_url?: string;
      max_selections?: number | string | null;
      expires_at?: string | null;
      shoot_date?: string | null;
      is_public_portfolio?: boolean;
      allow_download?: boolean;
    };

    if (body.mode === "demo") {
      const album = await createAlbumRecord({
        title: body.title?.trim() || DEMO_ALBUM_PRESET.title,
        client_name: body.client_name?.trim() || DEMO_ALBUM_PRESET.client_name,
        drive_folder_url: "https://drive.google.com/drive/folders/demo-album",
        drive_folder_id: "demo-album",
        source: "demo",
        max_selections: DEMO_ALBUM_PRESET.max_selections,
        expires_at: null,
        is_public_portfolio: true,
      });

      const syncStats = await syncAlbumPhotos(album.id, DEMO_ALBUM_PRESET.photos);
      const fullAlbum = await getAlbumWithStatsById(album.id);
      return NextResponse.json({
        album: fullAlbum,
        sync: syncStats,
      });
    }

    const title = (body.title || "").trim();
    if (!title) {
      return NextResponse.json(
        { error: "Vui lòng nhập tên album." },
        { status: 400 }
      );
    }

    const folderUrl = (body.drive_folder_url || "").trim();
    const folderId = extractDriveFolderId(folderUrl);
    if (!folderId) {
      return NextResponse.json(
        {
          error:
            "Link thư mục Google Drive không hợp lệ. Vui lòng dán link dạng https://drive.google.com/drive/folders/...",
        },
        { status: 400 }
      );
    }

    let maxSelections: number | null = null;
    if (
      body.max_selections !== undefined &&
      body.max_selections !== null &&
      String(body.max_selections).trim() !== ""
    ) {
      const parsed = Number(body.max_selections);
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > 10000) {
        return NextResponse.json(
          { error: "Giới hạn số ảnh chọn phải là số nguyên dương." },
          { status: 400 }
        );
      }
      maxSelections = parsed;
    }

    const apiKey = await getDriveApiKey();
    const fetched = await fetchDriveFolderImages(folderId, apiKey);

    const album = await createAlbumRecord({
      title,
      client_name: body.client_name || "",
      drive_folder_url: folderUrl,
      drive_folder_id: folderId,
      source: "google_drive",
      max_selections: maxSelections,
      expires_at: body.expires_at ? String(body.expires_at).trim() : null,
      shoot_date: body.shoot_date ? String(body.shoot_date).trim() : null,
      is_public_portfolio: Boolean(body.is_public_portfolio),
      allow_download: body.allow_download !== false,
    });

    const syncStats = await syncAlbumPhotos(album.id, fetched.photos);
    const fullAlbum = await getAlbumWithStatsById(album.id);

    return NextResponse.json({
      album: fullAlbum,
      sync: {
        ...syncStats,
        method: fetched.method,
        warning: fetched.warning,
      },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Không thể tạo album từ Google Drive.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
