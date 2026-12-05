import type { SyncPhotoInput } from "./db";

const IMAGE_EXTENSIONS = new Set([
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  ".gif",
  ".bmp",
  ".heic",
  ".heif",
  ".avif",
  ".tif",
  ".tiff",
]);

function isImageFilename(filename: string): boolean {
  const lower = filename.toLowerCase().trim();
  for (const ext of IMAGE_EXTENSIONS) {
    if (lower.endsWith(ext)) return true;
  }
  return false;
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&#x2F;/g, "/");
}

function naturalSortPhotos(photos: SyncPhotoInput[]): SyncPhotoInput[] {
  return [...photos].sort((a, b) =>
    a.filename.localeCompare(b.filename, undefined, {
      numeric: true,
      sensitivity: "base",
    })
  );
}

/**
 * Extracts a Google Drive folder ID from any standard Drive folder URL or raw ID.
 */
export function extractDriveFolderId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // Match /folders/<id>
  const folderMatch = trimmed.match(/\/folders\/([a-zA-Z0-9_-]{10,})/);
  if (folderMatch) return folderMatch[1];

  // Match ?id=<id> or &id=<id>
  const idParamMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
  if (idParamMatch) return idParamMatch[1];

  // Match raw folder ID
  if (/^[a-zA-Z0-9_-]{15,80}$/.test(trimmed)) {
    return trimmed;
  }

  return null;
}

export interface DriveFetchResult {
  photos: SyncPhotoInput[];
  method: "api" | "public_scrape";
  warning?: string;
}

/**
 * Fetches all image files inside a Google Drive folder.
 * Uses the official Drive API v3 when an API key is configured,
 * and falls back to Google Drive's public embedded folder view when no key is set.
 */
export async function fetchDriveFolderImages(
  folderId: string,
  apiKey?: string
): Promise<DriveFetchResult> {
  if (apiKey && apiKey.trim().length > 0) {
    return fetchViaDriveApi(folderId, apiKey.trim());
  }
  return fetchViaPublicFolderHtml(folderId);
}

interface DriveApiFile {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  imageMediaMetadata?: {
    width?: number;
    height?: number;
  };
}

async function fetchViaDriveApi(
  folderId: string,
  apiKey: string
): Promise<DriveFetchResult> {
  if (!/^[a-zA-Z0-9_-]{10,100}$/.test(folderId)) {
    throw new Error("Mã thư mục Google Drive không hợp lệ.");
  }
  const photos: SyncPhotoInput[] = [];
  let pageToken: string | undefined;

  do {
    const params = new URLSearchParams({
      q: `'${folderId}' in parents and trashed = false and mimeType != 'application/vnd.google-apps.folder'`,
      fields:
        "nextPageToken,files(id,name,mimeType,size,imageMediaMetadata(width,height))",
      pageSize: "1000",
      supportsAllDrives: "true",
      includeItemsFromAllDrives: "true",
      key: apiKey,
    });
    if (pageToken) {
      params.set("pageToken", pageToken);
    }

    const res = await fetch(
      `https://www.googleapis.com/drive/v3/files?${params.toString()}`,
      { cache: "no-store" }
    );

    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      if (res.status === 403 || res.status === 400) {
        throw new Error(
          `Google Drive API từ chối truy cập (${res.status}). Kiểm tra lại API Key trong Cài đặt hoặc đảm bảo thư mục đã mở chia sẻ "Bất kỳ ai có đường liên kết". ${errBody.slice(0, 140)}`
        );
      }
      if (res.status === 404) {
        throw new Error(
          'Không tìm thấy thư mục Google Drive. Hãy kiểm tra lại link và bật chia sẻ "Bất kỳ ai có đường liên kết" (Người xem).'
        );
      }
      throw new Error(`Lỗi Google Drive API (${res.status}).`);
    }

    const data = (await res.json()) as {
      files?: DriveApiFile[];
      nextPageToken?: string;
    };

    for (const file of data.files || []) {
      if (
        file.mimeType.startsWith("image/") ||
        isImageFilename(file.name)
      ) {
        photos.push({
          drive_file_id: file.id,
          filename: file.name,
          mime_type: file.mimeType || "image/jpeg",
          size_bytes: file.size ? Number(file.size) : 0,
          width: file.imageMediaMetadata?.width ?? null,
          height: file.imageMediaMetadata?.height ?? null,
        });
      }
    }

    pageToken = data.nextPageToken;
  } while (pageToken);

  if (photos.length === 0) {
    throw new Error(
      "Thư mục Google Drive này không có ảnh nào (hoặc ảnh đang nằm trong thư mục con). Hãy dán link thư mục chứa trực tiếp các file ảnh."
    );
  }

  return {
    photos: naturalSortPhotos(photos),
    method: "api",
  };
}

async function fetchViaPublicFolderHtml(
  folderId: string
): Promise<DriveFetchResult> {
  const url = `https://drive.google.com/embeddedfolderview?id=${encodeURIComponent(
    folderId
  )}#list`;

  const res = await fetch(url, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      "Accept-Language": "vi,en;q=0.9",
    },
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(
      `Không thể đọc thư mục Google Drive (mã ${res.status}). Hãy đảm bảo thư mục đang bật chia sẻ công khai "Bất kỳ ai có đường liên kết" hoặc cấu hình Google Drive API Key trong Cài đặt.`
    );
  }

  const html = await res.text();

  if (
    html.includes("accounts.google.com/ServiceLogin") ||
    html.includes("You need access") ||
    html.includes("Bạn cần có quyền truy cập")
  ) {
    throw new Error(
      'Thư mục Google Drive đang ở chế độ riêng tư. Hãy mở Google Drive → Chia sẻ → chọn "Bất kỳ ai có đường liên kết" (Người xem) rồi thử lại.'
    );
  }

  const found = new Map<string, SyncPhotoInput>();

  // Pattern 1: embeddedfolderview flip-entry blocks
  const entryRegex =
    /id="entry-([a-zA-Z0-9_-]{15,})"[\s\S]*?class="flip-entry-title">([^<]+)<\/div>/g;
  let match: RegExpExecArray | null;
  while ((match = entryRegex.exec(html)) !== null) {
    const fileId = match[1];
    const filename = decodeHtmlEntities(match[2].trim());
    if (isImageFilename(filename)) {
      found.set(fileId, {
        drive_file_id: fileId,
        filename,
        mime_type: guessMimeType(filename),
      });
    }
  }

  // Pattern 2: fallback direct file/d/<id> links with title nearby
  if (found.size === 0) {
    const linkRegex =
      /https:\/\/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]{15,})\/view[^>]*>[\s\S]*?<div[^>]*class="flip-entry-title"[^>]*>([^<]+)<\/div>/g;
    while ((match = linkRegex.exec(html)) !== null) {
      const fileId = match[1];
      const filename = decodeHtmlEntities(match[2].trim());
      if (isImageFilename(filename)) {
        found.set(fileId, {
          drive_file_id: fileId,
          filename,
          mime_type: guessMimeType(filename),
        });
      }
    }
  }

  const photos = naturalSortPhotos(Array.from(found.values()));

  if (photos.length === 0) {
    throw new Error(
      'Không tìm thấy ảnh nào từ thư mục công khai này. Hãy kiểm tra: (1) Thư mục đã bật "Bất kỳ ai có đường liên kết", (2) Link trỏ thẳng tới thư mục chứa ảnh, hoặc thêm Google Drive API Key miễn phí trong mục Cài đặt để đồng bộ ổn định 100%.'
    );
  }

  const warning =
    photos.length >= 45
      ? "Đang đồng bộ không cần API Key (Google giới hạn ~50 ảnh/trang ở chế độ công khai). Thêm Google Drive API Key miễn phí trong Cài đặt để đồng bộ không giới hạn hàng nghìn ảnh!"
      : undefined;

  return {
    photos,
    method: "public_scrape",
    warning,
  };
}

function guessMimeType(filename: string): string {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".gif")) return "image/gif";
  if (lower.endsWith(".heic") || lower.endsWith(".heif")) return "image/heic";
  return "image/jpeg";
}

export function getPhotoImageUrl(
  photo: { drive_file_id: string; direct_url: string | null },
  width: number
): string {
  if (photo.direct_url) {
    if (photo.direct_url.includes("images.unsplash.com")) {
      const url = new URL(photo.direct_url);
      url.searchParams.set("w", String(width));
      url.searchParams.set("q", width > 1200 ? "88" : "80");
      url.searchParams.set("auto", "format");
      url.searchParams.set("fit", "crop");
      return url.toString();
    }
    return photo.direct_url;
  }
  return `https://lh3.googleusercontent.com/d/${encodeURIComponent(
    photo.drive_file_id
  )}=w${width}`;
}
