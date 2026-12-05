import { NextResponse } from "next/server";
import {
  getPublicAppSettings,
  getSessionSecret,
  getSetting,
  isAdminAuthenticated,
  SESSION_COOKIE_NAME,
} from "@/lib/db";
import { verifyPassword, createSessionToken } from "@/lib/auth";

export async function GET() {
  const [authenticated, settings] = await Promise.all([
    isAdminAuthenticated(),
    getPublicAppSettings(),
  ]);
  return NextResponse.json({
    authenticated,
    studio_name: settings.studio_name,
    using_default_password: settings.using_default_password,
  });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { password?: string };
    const password = (body.password || "").trim();
    if (!password) {
      return NextResponse.json(
        { error: "Vui lòng nhập mật khẩu." },
        { status: 400 }
      );
    }

    const storedHash = await getSetting("admin_password_hash");
    if (!verifyPassword(password, storedHash)) {
      return NextResponse.json(
        { error: "Mật khẩu không chính xác." },
        { status: 401 }
      );
    }

    const secret = await getSessionSecret();
    const token = createSessionToken(secret);

    const res = NextResponse.json({ ok: true });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 365 * 24 * 60 * 60,
    });
    return res;
  } catch {
    return NextResponse.json(
      { error: "Yêu cầu không hợp lệ." },
      { status: 400 }
    );
  }
}
