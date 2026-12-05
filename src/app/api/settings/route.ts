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
      google_drive_api_key?: string;
      clear_drive_api_key?: boolean;
      current_password?: string;
      new_password?: string;
    };

    if (typeof body.studio_name === "string") {
      const name = body.studio_name.trim() || "Quy Studio";
      await setSetting("studio_name", name.slice(0, 60));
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
