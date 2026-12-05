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
  return `/api/drive/image/${encodeURIComponent(photo.drive_file_id)}?w=${width}`;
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
