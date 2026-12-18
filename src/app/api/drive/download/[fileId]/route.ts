import { NextResponse } from "next/server";
import {
  getDriveApiKey,
  getPhotoDownloadMetaByDriveFileId,
  isAdminAuthenticated,
} from "@/lib/db";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function sanitizeAsciiFilename(filename: string): string {
  const cleaned = filename
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .replace(/[^a-zA-Z0-9._ -]/g, "_")
    .replace(/\s+/g, "_")
    .trim();
  return cleaned || "photo.jpg";
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ fileId: string }> }
) {
  const { fileId } = await context.params;
  if (!fileId || !/^[a-zA-Z0-9_-]{8,100}$/.test(fileId)) {
    return new NextResponse("Invalid fileId", { status: 400 });
  }

  // Only allow downloading files registered in our albums (prevents open-proxy abuse)
  const meta = await getPhotoDownloadMetaByDriveFileId(fileId);
  if (!meta) {
    return new NextResponse("Not found", { status: 404 });
  }

  // Respect album allow_download setting for original photos (edited photos & owner always allowed)
  if (
    meta.category !== "edited" &&
    meta.allow_download === 0 &&
    !(await isAdminAuthenticated())
  ) {
    return new NextResponse("Download disabled for this album", {
      status: 403,
    });
  }

  const encodedId = encodeURIComponent(fileId);
  const apiKey = await getDriveApiKey();

  const candidates: string[] = [];
  if (apiKey) {
    candidates.push(
      `https://www.googleapis.com/drive/v3/files/${encodedId}?alt=media&key=${encodeURIComponent(apiKey)}`
    );
  }
  candidates.push(
    `https://drive.usercontent.google.com/download?id=${encodedId}&export=download&confirm=t`,
    `https://drive.google.com/uc?export=download&confirm=t&id=${encodedId}`,
    `https://lh3.googleusercontent.com/d/${encodedId}=s0`
  );

  const asciiName = sanitizeAsciiFilename(meta.filename);
  const utf8Name = encodeURIComponent(meta.filename.replace(/[\r\n"]/g, ""));

  for (const targetUrl of candidates) {
    try {
      const upstream = await fetch(targetUrl, {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        },
        redirect: "follow",
        cache: "no-store",
      });

      const contentType = (upstream.headers.get("content-type") || "").toLowerCase();
      if (
        upstream.ok &&
        upstream.body &&
        !contentType.includes("text/html") &&
        !contentType.includes("application/json")
      ) {
        const headers = new Headers();
        headers.set(
          "Content-Type",
          contentType && !contentType.includes("octet-stream")
            ? contentType
            : meta.mime_type || "image/jpeg"
        );
        headers.set(
          "Content-Disposition",
          `attachment; filename="${asciiName}"; filename*=UTF-8''${utf8Name}`
        );
        const contentLength = upstream.headers.get("content-length");
        if (contentLength) {
          headers.set("Content-Length", contentLength);
        }
        headers.set("Cache-Control", "private, max-age=3600");
        headers.set("X-Content-Type-Options", "nosniff");

        return new NextResponse(upstream.body, {
          status: 200,
          headers,
        });
      }
    } catch {
      // Try next candidate
    }
  }

  return new NextResponse("Unable to download image from Google Drive", {
    status: 502,
  });
}
