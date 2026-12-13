import { NextResponse } from "next/server";
import {
  DEFAULT_STUDIO_NAME,
  getPublicAppSettings,
  isAdminAuthenticated,
  setSetting,
} from "@/lib/db";
import { isSameOriginRequest } from "@/lib/auth";

function hasDangerousScheme(value: string): boolean {
  return /^(javascript|data|vbscript):/i.test(value.trim());
}

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  }
  return NextResponse.json(await getPublicAppSettings());
}

export async function PATCH(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      studio_name?: string;
      studio_tagline?: string;
      studio_bio?: string;
      contact_phone?: string;
      contact_zalo?: string;
      contact_facebook?: string;
      contact_instagram?: string;
      google_drive_api_key?: string;
      clear_drive_api_key?: boolean;
      vercel_api_token?: string;
      clear_vercel_token?: boolean;
    };

    if (typeof body.studio_name === "string") {
      const name = body.studio_name.trim() || DEFAULT_STUDIO_NAME;
      await setSetting("studio_name", name.slice(0, 60));
    }
    if (typeof body.studio_tagline === "string") {
      await setSetting(
        "studio_tagline",
        body.studio_tagline.trim().slice(0, 140)
      );
    }
    if (typeof body.studio_bio === "string") {
      await setSetting("studio_bio", body.studio_bio.trim().slice(0, 500));
    }
    if (typeof body.contact_phone === "string") {
      await setSetting(
        "contact_phone",
        body.contact_phone.trim().slice(0, 40)
      );
    }
    if (typeof body.contact_zalo === "string") {
      const val = body.contact_zalo.trim().slice(0, 200);
      if (hasDangerousScheme(val)) {
        return NextResponse.json(
          { error: "Link Zalo không hợp lệ." },
          { status: 400 }
        );
      }
      await setSetting("contact_zalo", val);
    }
    if (typeof body.contact_facebook === "string") {
      const val = body.contact_facebook.trim().slice(0, 200);
      if (hasDangerousScheme(val)) {
        return NextResponse.json(
          { error: "Link Facebook không hợp lệ." },
          { status: 400 }
        );
      }
      await setSetting("contact_facebook", val);
    }
    if (typeof body.contact_instagram === "string") {
      const val = body.contact_instagram.trim().slice(0, 200);
      if (hasDangerousScheme(val)) {
        return NextResponse.json(
          { error: "Link Instagram không hợp lệ." },
          { status: 400 }
        );
      }
      await setSetting("contact_instagram", val);
    }

    if (body.clear_drive_api_key) {
      await setSetting("google_drive_api_key", "");
    } else if (
      typeof body.google_drive_api_key === "string" &&
      body.google_drive_api_key.trim().length > 0
    ) {
      await setSetting(
        "google_drive_api_key",
        body.google_drive_api_key.trim().slice(0, 200)
      );
    }

    if (body.clear_vercel_token) {
      await setSetting("vercel_api_token", "");
    } else if (
      typeof body.vercel_api_token === "string" &&
      body.vercel_api_token.trim().length > 0
    ) {
      await setSetting(
        "vercel_api_token",
        body.vercel_api_token.trim().slice(0, 200)
      );
    }

    return NextResponse.json({
      ok: true,
      settings: await getPublicAppSettings(),
    });
  } catch {
    return NextResponse.json(
      { error: "Không thể cập nhật cài đặt." },
      { status: 400 }
    );
  }
}
