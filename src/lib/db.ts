import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { createClient, type Client, type InStatement, type Row } from "@libsql/client";
import { cookies } from "next/headers";
import {
  hashPassword,
  verifySessionToken,
  generateId,
  slugify,
} from "./auth";
import type {
  Album,
  AlbumWithStats,
  Photo,
  AppSettings,
  PublicStudioProfile,
  WorkflowStatus,
} from "./types";
import { parseShootDateFromTitle } from "./client-utils";

export const SESSION_COOKIE_NAME = "shotpics_session";
export const DEFAULT_STUDIO_NAME =
  (process.env.STUDIO_NAME || "My Photo Studio").trim() || "My Photo Studio";

export function isDatabaseConfigured(): boolean {
  if (process.env.TURSO_DATABASE_URL?.trim()) return true;
  // Local/self-hosted servers can use local SQLite in ./data/shotpics.db;
  // Vercel serverless filesystem is read-only so Turso is required there.
  return !process.env.VERCEL;
}

declare global {
  // eslint-disable-next-line no-var
  var __shotpicsClient: Client | undefined;
  // eslint-disable-next-line no-var
  var __shotpicsInitPromise: Promise<void> | undefined;
}

function getClient(): Client {
  if (!globalThis.__shotpicsClient) {
    const tursoUrl = process.env.TURSO_DATABASE_URL?.trim();
    if (tursoUrl) {
      globalThis.__shotpicsClient = createClient({
        url: tursoUrl,
        authToken: process.env.TURSO_AUTH_TOKEN?.trim() || undefined,
      });
    } else if (process.env.VERCEL) {
      throw new Error(
        "DATABASE_NOT_CONFIGURED: Thiếu biến môi trường TURSO_DATABASE_URL trên Vercel."
      );
    } else {
      const dataDir = path.join(process.cwd(), "data");
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }
      const dbPath = path.join(dataDir, "shotpics.db").replace(/\\/g, "/");
      globalThis.__shotpicsClient = createClient({
        url: `file:${dbPath}`,
      });
    }
  }
  return globalThis.__shotpicsClient;
}

async function ensureInitialized(): Promise<Client> {
  const client = getClient();
  if (!globalThis.__shotpicsInitPromise) {
    globalThis.__shotpicsInitPromise = (async () => {
      const schemaStatements: InStatement[] = [
        `CREATE TABLE IF NOT EXISTS settings (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL
        )`,
        `CREATE TABLE IF NOT EXISTS albums (
          id TEXT PRIMARY KEY,
          slug TEXT UNIQUE NOT NULL,
          title TEXT NOT NULL,
          client_name TEXT NOT NULL DEFAULT '',
          drive_folder_url TEXT NOT NULL,
          drive_folder_id TEXT NOT NULL,
          edited_folder_url TEXT NOT NULL DEFAULT '',
          edited_folder_id TEXT NOT NULL DEFAULT '',
          source TEXT NOT NULL DEFAULT 'google_drive',
          cover_photo_id TEXT,
          max_selections INTEGER,
          is_locked INTEGER NOT NULL DEFAULT 0,
          locked_at TEXT,
          locked_by TEXT,
          expires_at TEXT,
          shoot_date TEXT,
          is_public_portfolio INTEGER NOT NULL DEFAULT 0,
          allow_download INTEGER NOT NULL DEFAULT 1,
          workflow_status TEXT NOT NULL DEFAULT 'selecting',
          last_synced_at TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        )`,
        `CREATE TABLE IF NOT EXISTS photos (
          id TEXT PRIMARY KEY,
          album_id TEXT NOT NULL REFERENCES albums(id) ON DELETE CASCADE,
          drive_file_id TEXT NOT NULL,
          filename TEXT NOT NULL,
          mime_type TEXT NOT NULL DEFAULT 'image/jpeg',
          size_bytes INTEGER NOT NULL DEFAULT 0,
          width INTEGER,
          height INTEGER,
          direct_url TEXT,
          category TEXT NOT NULL DEFAULT 'original',
          is_hearted INTEGER NOT NULL DEFAULT 0,
          hearted_at TEXT,
          sort_order INTEGER NOT NULL DEFAULT 0,
          UNIQUE(album_id, drive_file_id)
        )`,
        `CREATE INDEX IF NOT EXISTS idx_photos_album_id ON photos(album_id)`,
        `CREATE INDEX IF NOT EXISTS idx_photos_hearted ON photos(album_id, is_hearted)`,
        `CREATE INDEX IF NOT EXISTS idx_albums_slug ON albums(slug)`,
        {
          sql: "INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)",
          args: ["studio_name", DEFAULT_STUDIO_NAME],
        },
        {
          sql: "INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)",
          args: ["studio_tagline", "Lưu giữ khoảnh khắc tự nhiên & cảm xúc"],
        },
        {
          sql: "INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)",
          args: [
            "studio_bio",
            "Chụp ảnh Kỷ yếu, Pre-wedding, Chân dung & Sự kiện theo phong cách tự nhiên, hiện đại. Giao ảnh nhanh và chọn ảnh trực tuyến tiện lợi.",
          ],
        },
        {
          sql: "INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)",
          args: ["contact_phone", ""],
        },
        {
          sql: "INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)",
          args: ["contact_zalo", ""],
        },
        {
          sql: "INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)",
          args: ["contact_facebook", ""],
        },
        {
          sql: "INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)",
          args: ["contact_instagram", ""],
        },
        {
          sql: "INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)",
          args: ["google_drive_api_key", process.env.GOOGLE_DRIVE_API_KEY || ""],
        },
        {
          sql: "INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)",
          args: [
            "session_secret",
            process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex"),
          ],
        },
        {
          sql: "INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)",
          args: ["admin_password_hash", hashPassword("admin123")],
        },
        {
          sql: "INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)",
          args: ["using_default_password", "1"],
        },
      ];

      await client.batch(schemaStatements, "write");

      // Safe migration for existing databases created before is_public_portfolio was added
      try {
        await client.execute(
          "ALTER TABLE albums ADD COLUMN is_public_portfolio INTEGER NOT NULL DEFAULT 0"
        );
      } catch {
        // Column already exists
      }
      try {
        await client.execute(
          "ALTER TABLE albums ADD COLUMN allow_download INTEGER NOT NULL DEFAULT 1"
        );
      } catch {
        // Column already exists
      }
      try {
        await client.execute(
          "ALTER TABLE albums ADD COLUMN workflow_status TEXT NOT NULL DEFAULT 'selecting'"
        );
        // Backfill already-locked albums as needing retouch
        await client.execute(
          "UPDATE albums SET workflow_status = 'retouching' WHERE is_locked = 1 AND workflow_status = 'selecting'"
        );
      } catch {
        // Column already exists
      }
      try {
        await client.execute(
          "ALTER TABLE albums ADD COLUMN edited_folder_url TEXT NOT NULL DEFAULT ''"
        );
      } catch {
        // Column already exists
      }
      try {
        await client.execute(
          "ALTER TABLE albums ADD COLUMN edited_folder_id TEXT NOT NULL DEFAULT ''"
        );
      } catch {
        // Column already exists
      }
      try {
        await client.execute(
          "ALTER TABLE photos ADD COLUMN category TEXT NOT NULL DEFAULT 'original'"
        );
      } catch {
        // Column already exists
      }
      try {
        await client.execute("ALTER TABLE albums ADD COLUMN shoot_date TEXT");
        // Backfill shoot_date from album titles like "TN 26.11.2026" or "Pre IUH 31.10.2026"
        const existingAlbums = await client.execute(
          "SELECT id, title FROM albums WHERE shoot_date IS NULL"
        );
        const backfillStmts: InStatement[] = [];
        for (const r of existingAlbums.rows) {
          const parsed = parseShootDateFromTitle(String(r.title || ""));
          if (parsed) {
            backfillStmts.push({
              sql: "UPDATE albums SET shoot_date = ? WHERE id = ?",
              args: [parsed, String(r.id)],
            });
          }
        }
        if (backfillStmts.length > 0) {
          await client.batch(backfillStmts, "write");
        }
      } catch {
        // Column already exists
      }
    })().catch((err) => {
      globalThis.__shotpicsInitPromise = undefined;
      throw err;
    });
  }
  await globalThis.__shotpicsInitPromise;
  return client;
}

function parseWorkflowStatus(raw: unknown, isLocked: number): WorkflowStatus {
  if (raw === "selecting" || raw === "retouching" || raw === "delivered") {
    return raw;
  }
  return isLocked === 1 ? "retouching" : "selecting";
}

function rowToAlbum(row: Row): Album {
  const isLocked = Number(row.is_locked ?? 0);
  return {
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    client_name: String(row.client_name ?? ""),
    drive_folder_url: String(row.drive_folder_url ?? ""),
    drive_folder_id: String(row.drive_folder_id ?? ""),
    edited_folder_url: String(row.edited_folder_url ?? ""),
    edited_folder_id: String(row.edited_folder_id ?? ""),
    source: row.source === "demo" ? "demo" : "google_drive",
    cover_photo_id: row.cover_photo_id ? String(row.cover_photo_id) : null,
    max_selections:
      row.max_selections !== null && row.max_selections !== undefined
        ? Number(row.max_selections)
        : null,
    is_locked: isLocked,
    locked_at: row.locked_at ? String(row.locked_at) : null,
    locked_by:
      row.locked_by === "client" || row.locked_by === "photographer"
        ? row.locked_by
        : null,
    expires_at: row.expires_at ? String(row.expires_at) : null,
    shoot_date: row.shoot_date ? String(row.shoot_date) : null,
    is_public_portfolio: Number(row.is_public_portfolio ?? 0),
    allow_download:
      row.allow_download !== null && row.allow_download !== undefined
        ? Number(row.allow_download)
        : 1,
    workflow_status: parseWorkflowStatus(row.workflow_status, isLocked),
    last_synced_at: row.last_synced_at ? String(row.last_synced_at) : null,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

function rowToPhoto(row: Row): Photo {
  return {
    id: String(row.id),
    album_id: String(row.album_id),
    drive_file_id: String(row.drive_file_id),
    filename: String(row.filename),
    mime_type: String(row.mime_type ?? "image/jpeg"),
    size_bytes: Number(row.size_bytes ?? 0),
    width:
      row.width !== null && row.width !== undefined ? Number(row.width) : null,
    height:
      row.height !== null && row.height !== undefined
        ? Number(row.height)
        : null,
    direct_url: row.direct_url ? String(row.direct_url) : null,
    category: row.category === "edited" ? "edited" : "original",
    is_hearted: Number(row.is_hearted ?? 0),
    hearted_at: row.hearted_at ? String(row.hearted_at) : null,
    sort_order: Number(row.sort_order ?? 0),
  };
}

function rowToCover(row: Row): AlbumWithStats["cover_photo"] {
  return {
    id: String(row.id),
    drive_file_id: String(row.drive_file_id),
    direct_url: row.direct_url ? String(row.direct_url) : null,
    filename: String(row.filename),
  };
}

export async function getSetting(key: string): Promise<string> {
  const db = await ensureInitialized();
  const res = await db.execute({
    sql: "SELECT value FROM settings WHERE key = ?",
    args: [key],
  });
  const row = res.rows[0];
  return row ? String(row.value ?? "") : "";
}

export async function setSetting(key: string, value: string): Promise<void> {
  const db = await ensureInitialized();
  await db.execute({
    sql: "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    args: [key, value],
  });
}

export async function getDriveApiKey(): Promise<string> {
  const saved = (await getSetting("google_drive_api_key")).trim();
  if (saved) return saved;
  return (process.env.GOOGLE_DRIVE_API_KEY || "").trim();
}

export async function getPublicStudioProfile(): Promise<PublicStudioProfile> {
  const [
    studioName,
    tagline,
    bio,
    phone,
    zalo,
    facebook,
    instagram,
  ] = await Promise.all([
    getSetting("studio_name"),
    getSetting("studio_tagline"),
    getSetting("studio_bio"),
    getSetting("contact_phone"),
    getSetting("contact_zalo"),
    getSetting("contact_facebook"),
    getSetting("contact_instagram"),
  ]);

  return {
    studio_name: studioName || DEFAULT_STUDIO_NAME,
    studio_tagline: tagline || "Lưu giữ khoảnh khắc tự nhiên & cảm xúc",
    studio_bio: bio || "",
    contact_phone: phone || "",
    contact_zalo: zalo || "",
    contact_facebook: facebook || "",
    contact_instagram: instagram || "",
  };
}

export async function getVercelApiToken(): Promise<string> {
  const saved = (await getSetting("vercel_api_token")).trim();
  if (saved) return saved;
  return (process.env.VERCEL_API_TOKEN || "").trim();
}

export async function getPublicAppSettings(): Promise<AppSettings> {
  const [profile, apiKey, vercelToken, usingDefault] = await Promise.all([
    getPublicStudioProfile(),
    getDriveApiKey(),
    getVercelApiToken(),
    getSetting("using_default_password"),
  ]);

  const preview =
    apiKey.length > 8
      ? `${apiKey.slice(0, 4)}••••••••${apiKey.slice(-4)}`
      : apiKey
        ? "••••••••"
        : "";

  const vercelPreview =
    vercelToken.length > 8
      ? `${vercelToken.slice(0, 4)}••••••••${vercelToken.slice(-4)}`
      : vercelToken
        ? "••••••••"
        : "";

  return {
    ...profile,
    has_drive_api_key: apiKey.length > 0,
    drive_api_key_preview: preview,
    has_vercel_token: vercelToken.length > 0,
    vercel_token_preview: vercelPreview,
    using_default_password: usingDefault === "1",
  };
}

export async function getOwnerSecretKey(): Promise<string> {
  const fromEnv = process.env.OWNER_SECRET_KEY?.trim();
  if (fromEnv) return fromEnv;
  const saved = (await getSetting("owner_secret_key")).trim();
  if (saved) return saved;
  const generated = `owner-${crypto.randomBytes(8).toString("hex")}`;
  await setSetting("owner_secret_key", generated);
  if (process.env.NODE_ENV !== "production") {
    console.log(
      `\n[ShotPics] Link bí mật mở trang quản lý local: http://localhost:3000/open/${generated}\n`
    );
  }
  return generated;
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return false;
  const secret =
    process.env.SESSION_SECRET?.trim() || (await getSetting("session_secret"));
  return verifySessionToken(token, secret);
}

export async function getSessionSecret(): Promise<string> {
  return (
    process.env.SESSION_SECRET?.trim() || (await getSetting("session_secret"))
  );
}

async function resolveAlbumCover(
  db: Client,
  albumId: string,
  coverPhotoId: string | null
): Promise<AlbumWithStats["cover_photo"]> {
  if (coverPhotoId) {
    const coverRes = await db.execute({
      sql: "SELECT id, drive_file_id, direct_url, filename FROM photos WHERE id = ? AND album_id = ?",
      args: [coverPhotoId, albumId],
    });
    if (coverRes.rows[0]) {
      return rowToCover(coverRes.rows[0]);
    }
  }
  const firstRes = await db.execute({
    sql: "SELECT id, drive_file_id, direct_url, filename FROM photos WHERE album_id = ? ORDER BY sort_order ASC, filename ASC LIMIT 1",
    args: [albumId],
  });
  return firstRes.rows[0] ? rowToCover(firstRes.rows[0]) : null;
}

export async function listAlbumsWithStats(): Promise<AlbumWithStats[]> {
  const db = await ensureInitialized();
  const res = await db.execute(`
    SELECT
      a.*,
      COALESCE(SUM(CASE WHEN p.id IS NOT NULL AND COALESCE(p.category, 'original') = 'original' THEN 1 ELSE 0 END), 0) AS photo_count,
      COALESCE(SUM(CASE WHEN p.id IS NOT NULL AND p.category = 'edited' THEN 1 ELSE 0 END), 0) AS edited_count,
      COALESCE(SUM(CASE WHEN p.is_hearted = 1 AND COALESCE(p.category, 'original') = 'original' THEN 1 ELSE 0 END), 0) AS hearted_count
    FROM albums a
    LEFT JOIN photos p ON p.album_id = a.id
    GROUP BY a.id
    ORDER BY a.created_at DESC
  `);

  return Promise.all(
    res.rows.map(async (row) => {
      const album = rowToAlbum(row);
      const cover = await resolveAlbumCover(db, album.id, album.cover_photo_id);
      return {
        ...album,
        photo_count: Number(row.photo_count ?? 0),
        edited_count: Number(row.edited_count ?? 0),
        hearted_count: Number(row.hearted_count ?? 0),
        cover_photo: cover,
      };
    })
  );
}

export async function listPublicPortfolioAlbums(): Promise<AlbumWithStats[]> {
  const db = await ensureInitialized();
  const res = await db.execute(`
    SELECT
      a.*,
      COALESCE(SUM(CASE WHEN p.id IS NOT NULL AND COALESCE(p.category, 'original') = 'original' THEN 1 ELSE 0 END), 0) AS photo_count,
      COALESCE(SUM(CASE WHEN p.id IS NOT NULL AND p.category = 'edited' THEN 1 ELSE 0 END), 0) AS edited_count,
      0 AS hearted_count
    FROM albums a
    LEFT JOIN photos p ON p.album_id = a.id
    WHERE a.is_public_portfolio = 1
    GROUP BY a.id
    ORDER BY a.created_at DESC
  `);

  return Promise.all(
    res.rows.map(async (row) => {
      const album = rowToAlbum(row);
      const cover = await resolveAlbumCover(db, album.id, album.cover_photo_id);
      return {
        ...album,
        photo_count: Number(row.photo_count ?? 0),
        edited_count: Number(row.edited_count ?? 0),
        hearted_count: 0,
        cover_photo: cover,
      };
    })
  );
}

export async function listPublicPortfolioShowcasePhotos(
  limit = 20
): Promise<Photo[]> {
  const db = await ensureInitialized();
  const res = await db.execute({
    sql: `
      SELECT p.*
      FROM photos p
      INNER JOIN albums a ON a.id = p.album_id
      WHERE a.is_public_portfolio = 1
      ORDER BY RANDOM()
      LIMIT ?
    `,
    args: [limit],
  });
  return res.rows.map(rowToPhoto);
}

export async function getAlbumWithStatsById(
  id: string
): Promise<AlbumWithStats | null> {
  const db = await ensureInitialized();
  const res = await db.execute({
    sql: `
      SELECT
        a.*,
        COALESCE(SUM(CASE WHEN p.id IS NOT NULL AND COALESCE(p.category, 'original') = 'original' THEN 1 ELSE 0 END), 0) AS photo_count,
        COALESCE(SUM(CASE WHEN p.id IS NOT NULL AND p.category = 'edited' THEN 1 ELSE 0 END), 0) AS edited_count,
        COALESCE(SUM(CASE WHEN p.is_hearted = 1 AND COALESCE(p.category, 'original') = 'original' THEN 1 ELSE 0 END), 0) AS hearted_count
      FROM albums a
      LEFT JOIN photos p ON p.album_id = a.id
      WHERE a.id = ?
      GROUP BY a.id
    `,
    args: [id],
  });

  const row = res.rows[0];
  if (!row) return null;

  const album = rowToAlbum(row);
  const cover = await resolveAlbumCover(db, album.id, album.cover_photo_id);

  return {
    ...album,
    photo_count: Number(row.photo_count ?? 0),
    edited_count: Number(row.edited_count ?? 0),
    hearted_count: Number(row.hearted_count ?? 0),
    cover_photo: cover,
  };
}

export async function getAlbumWithStatsBySlug(
  slug: string
): Promise<AlbumWithStats | null> {
  const db = await ensureInitialized();
  const res = await db.execute({
    sql: "SELECT id FROM albums WHERE slug = ?",
    args: [slug],
  });
  const row = res.rows[0];
  if (!row) return null;
  return getAlbumWithStatsById(String(row.id));
}

export async function photoExistsByDriveFileId(
  driveFileId: string
): Promise<boolean> {
  const db = await ensureInitialized();
  const res = await db.execute({
    sql: "SELECT 1 FROM photos WHERE drive_file_id = ? LIMIT 1",
    args: [driveFileId],
  });
  return res.rows.length > 0;
}

export async function getPhotoDownloadMetaByDriveFileId(driveFileId: string): Promise<{
  filename: string;
  mime_type: string;
  category: "original" | "edited";
  allow_download: number;
} | null> {
  const db = await ensureInitialized();
  const res = await db.execute({
    sql: `
      SELECT p.filename, p.mime_type, COALESCE(p.category, 'original') AS category,
             COALESCE(a.allow_download, 1) AS allow_download
      FROM photos p
      INNER JOIN albums a ON a.id = p.album_id
      WHERE p.drive_file_id = ?
      LIMIT 1
    `,
    args: [driveFileId],
  });
  const row = res.rows[0];
  if (!row) return null;
  return {
    filename: String(row.filename || "photo.jpg"),
    mime_type: String(row.mime_type || "image/jpeg"),
    category: row.category === "edited" ? "edited" : "original",
    allow_download: Number(row.allow_download ?? 1),
  };
}

export async function getAlbumPhotos(albumId: string): Promise<Photo[]> {
  const db = await ensureInitialized();
  const res = await db.execute({
    sql: "SELECT * FROM photos WHERE album_id = ? ORDER BY sort_order ASC, filename ASC",
    args: [albumId],
  });
  return res.rows.map(rowToPhoto);
}

export interface SyncPhotoInput {
  drive_file_id: string;
  filename: string;
  mime_type?: string;
  size_bytes?: number;
  width?: number | null;
  height?: number | null;
  direct_url?: string | null;
}

export async function createAlbumRecord(input: {
  title: string;
  client_name?: string;
  drive_folder_url: string;
  drive_folder_id: string;
  source?: "google_drive" | "demo";
  max_selections?: number | null;
  expires_at?: string | null;
  shoot_date?: string | null;
  is_public_portfolio?: boolean;
  allow_download?: boolean;
}): Promise<Album> {
  const db = await ensureInitialized();
  const id = generateId("alb");
  const slug = slugify(input.title);
  const now = new Date().toISOString();
  const resolvedShootDate =
    input.shoot_date?.trim() ||
    parseShootDateFromTitle(input.title) ||
    now.slice(0, 10);

  await db.execute({
    sql: `
      INSERT INTO albums (
        id, slug, title, client_name, drive_folder_url, drive_folder_id,
        source, max_selections, expires_at, shoot_date, is_public_portfolio, allow_download, last_synced_at, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    args: [
      id,
      slug,
      input.title.trim(),
      (input.client_name || "").trim(),
      input.drive_folder_url.trim(),
      input.drive_folder_id.trim(),
      input.source || "google_drive",
      input.max_selections ?? null,
      input.expires_at || null,
      resolvedShootDate,
      input.is_public_portfolio ? 1 : 0,
      input.allow_download === false ? 0 : 1,
      now,
      now,
      now,
    ],
  });

  const created = await db.execute({
    sql: "SELECT * FROM albums WHERE id = ?",
    args: [id],
  });
  return rowToAlbum(created.rows[0]);
}

export async function updateAlbumRecord(
  id: string,
  fields: {
    title: string;
    client_name: string;
    max_selections: number | null;
    is_locked: number;
    locked_at: string | null;
    locked_by: "client" | "photographer" | null;
    cover_photo_id: string | null;
    expires_at: string | null;
    shoot_date: string | null;
    is_public_portfolio: number;
    allow_download: number;
    workflow_status: WorkflowStatus;
  }
): Promise<AlbumWithStats | null> {
  const db = await ensureInitialized();
  const now = new Date().toISOString();
  await db.execute({
    sql: `
      UPDATE albums
      SET title = ?, client_name = ?, max_selections = ?, is_locked = ?,
          locked_at = ?, locked_by = ?, cover_photo_id = ?, expires_at = ?, shoot_date = ?,
          is_public_portfolio = ?, allow_download = ?, workflow_status = ?, updated_at = ?
      WHERE id = ?
    `,
    args: [
      fields.title,
      fields.client_name,
      fields.max_selections,
      fields.is_locked,
      fields.locked_at,
      fields.locked_by,
      fields.cover_photo_id,
      fields.expires_at,
      fields.shoot_date,
      fields.is_public_portfolio,
      fields.allow_download,
      fields.workflow_status,
      now,
      id,
    ],
  });
  return getAlbumWithStatsById(id);
}

export async function updateAlbumEditedFolder(
  id: string,
  editedFolderUrl: string,
  editedFolderId: string,
  markDelivered: boolean
): Promise<void> {
  const db = await ensureInitialized();
  const now = new Date().toISOString();
  if (markDelivered) {
    await db.execute({
      sql: `
        UPDATE albums
        SET edited_folder_url = ?, edited_folder_id = ?, workflow_status = 'delivered', updated_at = ?
        WHERE id = ?
      `,
      args: [editedFolderUrl, editedFolderId, now, id],
    });
  } else {
    await db.execute({
      sql: `
        UPDATE albums
        SET edited_folder_url = ?, edited_folder_id = ?, updated_at = ?
        WHERE id = ?
      `,
      args: [editedFolderUrl, editedFolderId, now, id],
    });
  }
}

export async function clearAlbumEditedPhotos(albumId: string): Promise<void> {
  const db = await ensureInitialized();
  const now = new Date().toISOString();
  await db.batch(
    [
      {
        sql: "DELETE FROM photos WHERE album_id = ? AND category = 'edited'",
        args: [albumId],
      },
      {
        sql: "UPDATE albums SET edited_folder_url = '', edited_folder_id = '', updated_at = ? WHERE id = ?",
        args: [now, albumId],
      },
    ],
    "write"
  );
}

export async function lockAlbumByClient(albumId: string): Promise<void> {
  const db = await ensureInitialized();
  const now = new Date().toISOString();
  await db.execute({
    sql: `
      UPDATE albums
      SET is_locked = 1, locked_at = ?, locked_by = 'client',
          workflow_status = CASE WHEN workflow_status = 'delivered' THEN 'delivered' ELSE 'retouching' END,
          updated_at = ?
      WHERE id = ?
    `,
    args: [now, now, albumId],
  });
}

export async function deleteAlbumRecord(id: string): Promise<boolean> {
  const db = await ensureInitialized();
  await db.execute({
    sql: "DELETE FROM photos WHERE album_id = ?",
    args: [id],
  });
  const res = await db.execute({
    sql: "DELETE FROM albums WHERE id = ?",
    args: [id],
  });
  return (res.rowsAffected ?? 0) > 0;
}

/**
 * Syncs photos for an album in a single batch transaction while preserving existing heart states!
 */
export async function syncAlbumPhotos(
  albumId: string,
  incomingPhotos: SyncPhotoInput[],
  category: "original" | "edited" = "original"
): Promise<{ added: number; updated: number; removed: number; total: number }> {
  const db = await ensureInitialized();
  const existingRes = await db.execute({
    sql: "SELECT id, drive_file_id FROM photos WHERE album_id = ? AND COALESCE(category, 'original') = ?",
    args: [albumId, category],
  });

  const existingByDriveId = new Map(
    existingRes.rows.map((r) => [String(r.drive_file_id), String(r.id)])
  );
  const incomingIds = new Set(incomingPhotos.map((p) => p.drive_file_id));

  let added = 0;
  let updated = 0;
  let removed = 0;

  const statements: InStatement[] = [];

  incomingPhotos.forEach((photo, index) => {
    const prevId = existingByDriveId.get(photo.drive_file_id);
    if (prevId) {
      statements.push({
        sql: `
          UPDATE photos
          SET filename = ?, mime_type = ?, size_bytes = ?, width = ?, height = ?, direct_url = ?, sort_order = ?, category = ?
          WHERE id = ?
        `,
        args: [
          photo.filename,
          photo.mime_type || "image/jpeg",
          photo.size_bytes ?? 0,
          photo.width ?? null,
          photo.height ?? null,
          photo.direct_url ?? null,
          index,
          category,
          prevId,
        ],
      });
      updated++;
    } else {
      statements.push({
        sql: `
          INSERT OR REPLACE INTO photos (
            id, album_id, drive_file_id, filename, mime_type, size_bytes,
            width, height, direct_url, category, is_hearted, hearted_at, sort_order
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, NULL, ?)
        `,
        args: [
          generateId("pho"),
          albumId,
          photo.drive_file_id,
          photo.filename,
          photo.mime_type || "image/jpeg",
          photo.size_bytes ?? 0,
          photo.width ?? null,
          photo.height ?? null,
          photo.direct_url ?? null,
          category,
          index,
        ],
      });
      added++;
    }
  });

  for (const [driveFileId, prevId] of existingByDriveId.entries()) {
    if (!incomingIds.has(driveFileId)) {
      statements.push({
        sql: "DELETE FROM photos WHERE id = ?",
        args: [prevId],
      });
      removed++;
    }
  }

  const now = new Date().toISOString();
  statements.push({
    sql: "UPDATE albums SET last_synced_at = ?, updated_at = ? WHERE id = ?",
    args: [now, now, albumId],
  });

  // Chunk large batches (e.g. 500+ photos) to keep payload size healthy on Turso HTTP
  const CHUNK_SIZE = 100;
  for (let i = 0; i < statements.length; i += CHUNK_SIZE) {
    await db.batch(statements.slice(i, i + CHUNK_SIZE), "write");
  }

  return { added, updated, removed, total: incomingPhotos.length };
}

export async function togglePhotoHeart(params: {
  albumId: string;
  photoId: string;
  hearted?: boolean;
  bypassLock?: boolean;
}): Promise<
  | {
      ok: true;
      photo: Photo;
      hearted_count: number;
      max_selections: number | null;
    }
  | {
      ok: false;
      code: "NOT_FOUND" | "LOCKED" | "LIMIT_REACHED";
      message: string;
      hearted_count?: number;
      max_selections?: number | null;
    }
> {
  const db = await ensureInitialized();
  const albumRes = await db.execute({
    sql: "SELECT * FROM albums WHERE id = ?",
    args: [params.albumId],
  });
  if (!albumRes.rows[0]) {
    return { ok: false, code: "NOT_FOUND", message: "Không tìm thấy album." };
  }
  const album = rowToAlbum(albumRes.rows[0]);

  if (album.is_locked === 1 && !params.bypassLock) {
    return {
      ok: false,
      code: "LOCKED",
      message:
        "Album đã được chốt và khóa. Liên hệ nhiếp ảnh gia nếu bạn cần thay đổi.",
    };
  }

  if (album.expires_at && !params.bypassLock) {
    const expiryEnd = new Date(
      album.expires_at.length === 10
        ? `${album.expires_at}T23:59:59+07:00`
        : album.expires_at
    );
    if (!Number.isNaN(expiryEnd.getTime()) && Date.now() > expiryEnd.getTime()) {
      return {
        ok: false,
        code: "LOCKED",
        message:
          "Album này đã hết hạn chọn ảnh. Vui lòng liên hệ nhiếp ảnh gia để gia hạn.",
      };
    }
  }

  const photoRes = await db.execute({
    sql: "SELECT * FROM photos WHERE id = ? AND album_id = ?",
    args: [params.photoId, params.albumId],
  });
  if (!photoRes.rows[0]) {
    return { ok: false, code: "NOT_FOUND", message: "Không tìm thấy ảnh." };
  }
  const photo = rowToPhoto(photoRes.rows[0]);
  if (photo.category === "edited") {
    return {
      ok: false,
      code: "LOCKED",
      message: "Ảnh đã chỉnh sửa không dùng để thả tim chọn ảnh.",
    };
  }

  const nextHearted =
    typeof params.hearted === "boolean"
      ? params.hearted
        ? 1
        : 0
      : photo.is_hearted === 1
        ? 0
        : 1;

  const countRes = await db.execute({
    sql: "SELECT COUNT(*) AS cnt FROM photos WHERE album_id = ? AND is_hearted = 1 AND COALESCE(category, 'original') = 'original'",
    args: [params.albumId],
  });
  const currentCount = Number(countRes.rows[0]?.cnt ?? 0);

  if (
    nextHearted === 1 &&
    photo.is_hearted === 0 &&
    album.max_selections !== null &&
    album.max_selections > 0 &&
    currentCount >= album.max_selections &&
    !params.bypassLock
  ) {
    return {
      ok: false,
      code: "LIMIT_REACHED",
      message: `Bạn đã chọn đủ tối đa ${album.max_selections} ảnh. Hãy bỏ tim một ảnh khác nếu muốn đổi.`,
      hearted_count: currentCount,
      max_selections: album.max_selections,
    };
  }

  const now = new Date().toISOString();
  await db.batch(
    [
      {
        sql: "UPDATE photos SET is_hearted = ?, hearted_at = ? WHERE id = ?",
        args: [nextHearted, nextHearted === 1 ? now : null, photo.id],
      },
      {
        sql: "UPDATE albums SET updated_at = ? WHERE id = ?",
        args: [now, album.id],
      },
    ],
    "write"
  );

  const [updatedPhotoRes, newCountRes] = await Promise.all([
    db.execute({ sql: "SELECT * FROM photos WHERE id = ?", args: [photo.id] }),
    db.execute({
      sql: "SELECT COUNT(*) AS cnt FROM photos WHERE album_id = ? AND is_hearted = 1 AND COALESCE(category, 'original') = 'original'",
      args: [params.albumId],
    }),
  ]);

  return {
    ok: true,
    photo: rowToPhoto(updatedPhotoRes.rows[0]),
    hearted_count: Number(newCountRes.rows[0]?.cnt ?? 0),
    max_selections: album.max_selections,
  };
}
