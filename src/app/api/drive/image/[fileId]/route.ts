import { NextResponse } from "next/server";
import { photoExistsByDriveFileId } from "@/lib/db";

export async function GET(
  request: Request,
  context: { params: Promise<{ fileId: string }> }
) {
  const { fileId } = await context.params;
  if (!fileId || !/^[a-zA-Z0-9_-]{8,100}$/.test(fileId)) {
    return new NextResponse("Invalid fileId", { status: 400 });
  }

  // Prevent open-proxy abuse: only proxy Google Drive files registered in our albums
  const exists = await photoExistsByDriveFileId(fileId);
  if (!exists) {
    return new NextResponse("Not found", { status: 404 });
  }

  const { searchParams } = new URL(request.url);
  const rawWidth = Number(searchParams.get("w") || "800");
  const width = Math.min(
    Math.max(Number.isFinite(rawWidth) ? Math.round(rawWidth) : 800, 200),
    2400
  );

  const candidates = [
    `https://lh3.googleusercontent.com/d/${encodeURIComponent(fileId)}=w${width}`,
    `https://drive.google.com/thumbnail?id=${encodeURIComponent(fileId)}&sz=w${width}`,
  ];

  for (const targetUrl of candidates) {
    try {
      const upstream = await fetch(targetUrl, {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        },
        redirect: "follow",
        cache: "force-cache",
      });

      const contentType = upstream.headers.get("content-type") || "";
      if (upstream.ok && contentType.startsWith("image/")) {
        const buffer = await upstream.arrayBuffer();
        return new NextResponse(buffer, {
          status: 200,
          headers: {
            "Content-Type": contentType,
            "Cache-Control":
              "public, max-age=86400, stale-while-revalidate=604800",
          },
        });
      }
    } catch {
      // try next candidate
    }
  }

  return new NextResponse("Image unavailable", { status: 404 });
}
