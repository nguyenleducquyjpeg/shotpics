import type { ExportFormat } from "./types";

export function getClientPhotoUrl(
  photo: { drive_file_id: string; direct_url: string | null },
  width: number
): string {
  if (photo.direct_url) {
    try {
      if (photo.direct_url.includes("images.unsplash.com")) {
        const url = new URL(photo.direct_url);
        url.searchParams.set("w", String(width));
        url.searchParams.set("q", width > 1200 ? "88" : "80");
        url.searchParams.set("auto", "format");
        url.searchParams.set("fit", "crop");
        return url.toString();
      }
    } catch {
      return photo.direct_url;
    }
    return photo.direct_url;
  }
  const safeW = Math.min(Math.max(Math.round(width), 200), 2400);
  // Load directly from Google's global CDN (0 Vercel bandwidth, 2-3x faster!)
  return `https://lh3.googleusercontent.com/d/${encodeURIComponent(
    photo.drive_file_id
  )}=w${safeW}`;
}

export function getClientPhotoFallbackUrl(
  photo: { drive_file_id: string; direct_url: string | null },
  width: number
): string | null {
  if (photo.direct_url) return null;
  const safeW = Math.min(Math.max(Math.round(width), 200), 2400);
  return `https://drive.google.com/thumbnail?id=${encodeURIComponent(
    photo.drive_file_id
  )}&sz=w${safeW}`;
}

export function handleDriveImageError(
  e: React.SyntheticEvent<HTMLImageElement>,
  photo: { drive_file_id: string; direct_url: string | null },
  width: number
): void {
  const img = e.currentTarget;
  const stage = img.dataset.fallbackStage || "0";
  if (stage === "0") {
    const fallback = getClientPhotoFallbackUrl(photo, width);
    if (fallback) {
      img.dataset.fallbackStage = "1";
      img.src = fallback;
      return;
    }
  }
  if (stage === "1" && !photo.direct_url) {
    img.dataset.fallbackStage = "2";
    img.src = `/api/drive/image/${encodeURIComponent(
      photo.drive_file_id
    )}?w=${Math.min(Math.max(Math.round(width), 200), 2400)}`;
  }
}

export function stripFileExtension(filename: string): string {
  const idx = filename.lastIndexOf(".");
  if (idx <= 0) return filename;
  return filename.slice(0, idx);
}

export function formatSelectedFilenames(
  filenames: string[],
  format: ExportFormat
): string {
  switch (format) {
    case "lightroom_comma":
      return filenames.join(", ");
    case "lightroom_no_ext":
      return filenames.map(stripFileExtension).join(", ");
    case "newline":
      return filenames.join("\n");
    case "windows_or":
      return filenames.map((f) => `"${stripFileExtension(f)}"`).join(" OR ");
    default:
      return filenames.join(", ");
  }
}
