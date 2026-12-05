import { NextResponse } from "next/server";
import {
  getPublicAppSettings,
  getSetting,
  isAdminAuthenticated,
  setSetting,
} from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/auth";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  }
  return NextResponse.json(await getPublicAppSettings());
}

export async function PATCH(request: Request) {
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
      current_password?: string;
      new_password?: string;
    };

    if (typeof body.studio_name === "string") {
      const name = body.studio_name.trim() || "Quy Studio";
      await setSetting("studio_name", name.slice(0, 60));
    }
    if (typeof body.studio_tagline === "string") {
      await setSetting("studio_tagline", body.studio_tagline.trim().slice(0, 140));
    }
    if (typeof body.studio_bio === "string") {
      await setSetting("studio_bio", body.studio_bio.trim().slice(0, 500));
    }
    if (typeof body.contact_phone === "string") {
      await setSetting("contact_phone", body.contact_phone.trim().slice(0, 40));
    }
    if (typeof body.contact_zalo === "string") {
      await setSetting("contact_zalo", body.contact_zalo.trim().slice(0, 200));
    }
    if (typeof body.contact_facebook === "string") {
      const val = body.contact_facebook.trim().slice(0, 200);
      if (/^(javascript|data|vbscript):/i.test(val)) {
        return NextResponse.json(
          { error: "Link Facebook không hợp lệ." },
          { status: 400 }
        );
      }
      await setSetting("contact_facebook", val);
    }
    if (typeof body.contact_instagram === "string") {
      const val = body.contact_instagram.trim().slice(0, 200);
      if (/^(javascript|data|vbscript):/i.test(val)) {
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
      await setSetting("google_drive_api_key", body.google_drive_api_key.trim());
    }

    if (body.new_password) {
      const current = body.current_password || "";
      const storedHash = await getSetting("admin_password_hash");
      if (!verifyPassword(current, storedHash)) {
        return NextResponse.json(
          { error: "Mật khẩu hiện tại không đúng." },
          { status: 400 }
        );
      }
      if (body.new_password.trim().length < 6) {
        return NextResponse.json(
          { error: "Mật khẩu mới phải có ít nhất 6 ký tự." },
          { status: 400 }
        );
      }
      await setSetting("admin_password_hash", hashPassword(body.new_password.trim()));
      await setSetting("using_default_password", "0");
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
