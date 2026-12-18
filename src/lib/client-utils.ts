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

export function getClientPhotoDownloadUrl(photo: {
  drive_file_id: string;
  direct_url: string | null;
}): string {
  if (photo.direct_url) return photo.direct_url;
  // Same-origin streaming route with Content-Disposition: attachment so iOS & Android
  // download directly to the phone instead of hijacking into the Google Drive mobile app.
  return `/api/drive/download/${encodeURIComponent(photo.drive_file_id)}`;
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

/**
 * Generates a safe, self-contained Windows .bat script that copies all selected
 * JPG + RAW files (from current folder and optional Raw/ subfolder) into .\Da_Chon
 * so Photoshop / Camera Raw users can filter hundreds of photos in 1 double-click.
 */
export function buildWindowsFilterBat(
  albumTitle: string,
  filenames: string[],
  studioName = "ShotPics"
): string {
  // Strictly sanitize base names to prevent batch metacharacter injection
  const safeBaseNames = Array.from(
    new Set(
      filenames
        .map((f) => stripFileExtension(f).replace(/[&|<>^%!"'`$;]/g, "").trim())
        .filter((name) => name.length > 0 && !name.includes(".."))
    )
  );

  const sanitizeAscii = (text: string) =>
    text
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D")
      .replace(/[&|<>^%!"'`$;]/g, "")
      .trim();

  const safeTitle = sanitizeAscii(albumTitle);
  const safeStudio = (sanitizeAscii(studioName) || "SHOTPICS").toUpperCase();

  const lines: string[] = [
    "@echo off",
    "chcp 65001 >nul",
    "setlocal enabledelayedexpansion",
    'pushd "%~dp0"',
    "echo ========================================================",
    `echo   ${safeStudio} - TU DONG TACH ANH DA CHON (${safeBaseNames.length} anh)`,
    `echo   Album: ${safeTitle || "Album"}`,
    "echo ========================================================",
    "echo.",
    'if not exist "Da_Chon" mkdir "Da_Chon"',
    'set "HAS_RAW=0"',
    'if exist "Raw" (',
    '  set "HAS_RAW=1"',
    '  if not exist "Da_Chon\\Raw" mkdir "Da_Chon\\Raw"',
    ")",
    "set /a COUNT_MAIN=0",
    "set /a COUNT_RAW=0",
    "",
  ];

  for (const base of safeBaseNames) {
    lines.push(
      `for %%F in ("${base}.*") do (`,
      `  if /i not "%%~xF"==".bat" (`,
      `    copy /y "%%F" "Da_Chon\\" >nul 2>&1 && set /a COUNT_MAIN+=1`,
      `  )`,
      `)`
    );
    lines.push(
      `if "!HAS_RAW!"=="1" (`,
      `  for %%R in ("Raw\\${base}.*") do (`,
      `    copy /y "%%R" "Da_Chon\\Raw\\" >nul 2>&1 && set /a COUNT_RAW+=1`,
      `  )`,
      `)`
    );
  }

  lines.push(
    "",
    "echo.",
    "echo ========================================================",
    "echo   HOAN TAT!",
    "echo   - Da copy !COUNT_MAIN! file anh vao thu muc: Da_Chon",
    'if "!HAS_RAW!"=="1" echo   - Da copy !COUNT_RAW! file RAW vao thu muc: Da_Chon\\Raw',
    "echo ========================================================",
    "echo.",
    'explorer "Da_Chon"',
    "pause",
    "popd"
  );

  // Use Windows CRLF line endings for 100% cmd.exe compatibility
  return lines.join("\r\n") + "\r\n";
}

/**
 * Extracts a YYYY-MM-DD shoot date from Vietnamese photographer album titles like:
 * "TN 08.12.2026", "Pre IUH 31/10/2026", "Kỷ yếu 15-11-2026", or "2026-11-20".
 */
export function parseShootDateFromTitle(title: string): string | null {
  if (!title) return null;

  // Match dd.mm.yyyy, dd/mm/yyyy, dd-mm-yyyy
  const dmy = title.match(/\b(\d{1,2})[./-](\d{1,2})[./-](20\d{2})\b/);
  if (dmy) {
    const day = Number(dmy[1]);
    const month = Number(dmy[2]);
    const year = Number(dmy[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }
  }

  // Match yyyy-mm-dd or yyyy.mm.dd or yyyy/mm/dd
  const ymd = title.match(/\b(20\d{2})[./-](\d{1,2})[./-](\d{1,2})\b/);
  if (ymd) {
    const year = Number(ymd[1]);
    const month = Number(ymd[2]);
    const day = Number(ymd[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }
  }

  return null;
}

/**
 * Resolves the effective YYYY-MM-DD show date for an album:
 * 1) Explicit shoot_date
 * 2) Parsed from title (e.g. "TN 26.11.2026")
 * 3) Fallback to created_at date
 */
export function getAlbumEffectiveShootDate(album: {
  shoot_date?: string | null;
  title: string;
  created_at: string;
}): string {
  if (album.shoot_date && /^\d{4}-\d{2}-\d{2}/.test(album.shoot_date)) {
    return album.shoot_date.slice(0, 10);
  }
  const parsed = parseShootDateFromTitle(album.title);
  if (parsed) return parsed;
  return album.created_at.slice(0, 10);
}
