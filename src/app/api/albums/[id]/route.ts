import { NextResponse } from "next/server";
import {
  deleteAlbumRecord,
  getAlbumPhotos,
  getAlbumWithStatsById,
  isAdminAuthenticated,
  updateAlbumRecord,
} from "@/lib/db";
import { isSameOriginRequest } from "@/lib/auth";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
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

  const photos = await getAlbumPhotos(id);
  return NextResponse.json({ album, photos });
}

export async function PATCH(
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
  const existing = await getAlbumWithStatsById(id);
  if (!existing) {
    return NextResponse.json(
      { error: "Không tìm thấy album." },
      { status: 404 }
    );
  }

  try {
    const body = (await request.json()) as {
      title?: string;
      client_name?: string;
      max_selections?: number | string | null;
      is_locked?: boolean;
      cover_photo_id?: string | null;
      expires_at?: string | null;
      shoot_date?: string | null;
      is_public_portfolio?: boolean;
      allow_download?: boolean;
      workflow_status?: "selecting" | "retouching" | "delivered";
    };

    const now = new Date().toISOString();

    const nextTitle =
      typeof body.title === "string" && body.title.trim()
        ? body.title.trim()
        : existing.title;

    const nextClientName =
      typeof body.client_name === "string"
        ? body.client_name.trim()
        : existing.client_name;

    let nextMax = existing.max_selections;
    if (body.max_selections !== undefined) {
      if (
        body.max_selections === null ||
        String(body.max_selections).trim() === ""
      ) {
        nextMax = null;
      } else {
        const parsed = Number(body.max_selections);
        if (!Number.isInteger(parsed) || parsed < 1 || parsed > 10000) {
          return NextResponse.json(
            { error: "Giới hạn ảnh không hợp lệ." },
            { status: 400 }
          );
        }
        nextMax = parsed;
      }
    }

    let nextLocked = existing.is_locked;
    let nextLockedAt = existing.locked_at;
    let nextLockedBy = existing.locked_by;

    if (typeof body.is_locked === "boolean") {
      if (body.is_locked) {
        nextLocked = 1;
        nextLockedAt = now;
        nextLockedBy = "photographer";
      } else {
        nextLocked = 0;
        nextLockedAt = null;
        nextLockedBy = null;
      }
    }

    const nextCover =
      body.cover_photo_id !== undefined
        ? body.cover_photo_id
        : existing.cover_photo_id;

    const nextExpires =
      body.expires_at !== undefined
        ? body.expires_at
          ? String(body.expires_at).trim()
          : null
        : existing.expires_at;

    const nextShootDate =
      body.shoot_date !== undefined
        ? body.shoot_date
          ? String(body.shoot_date).trim()
          : null
        : existing.shoot_date;

    const nextPublicPortfolio =
      typeof body.is_public_portfolio === "boolean"
        ? body.is_public_portfolio
          ? 1
          : 0
        : existing.is_public_portfolio;

    const nextAllowDownload =
      typeof body.allow_download === "boolean"
        ? body.allow_download
          ? 1
          : 0
        : existing.allow_download;

    const nextWorkflowStatus =
      body.workflow_status === "selecting" ||
      body.workflow_status === "retouching" ||
      body.workflow_status === "delivered"
        ? body.workflow_status
        : existing.workflow_status;

    const updated = await updateAlbumRecord(id, {
      title: nextTitle,
      client_name: nextClientName,
      max_selections: nextMax,
      is_locked: nextLocked,
      locked_at: nextLockedAt,
      locked_by: nextLockedBy,
      cover_photo_id: nextCover,
      expires_at: nextExpires,
      shoot_date: nextShootDate,
      is_public_portfolio: nextPublicPortfolio,
      allow_download: nextAllowDownload,
      workflow_status: nextWorkflowStatus,
    });

    return NextResponse.json({ album: updated });
  } catch {
    return NextResponse.json(
      { error: "Không thể cập nhật album." },
      { status: 400 }
    );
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
  const deleted = await deleteAlbumRecord(id);
  if (!deleted) {
    return NextResponse.json(
      { error: "Không tìm thấy album." },
      { status: 404 }
    );
  }
  return NextResponse.json({ ok: true });
}
