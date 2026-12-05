import crypto from "node:crypto";
import { NextResponse } from "next/server";
import {
  getOwnerSecretKey,
  getSessionSecret,
  SESSION_COOKIE_NAME,
} from "@/lib/db";
import { createSessionToken } from "@/lib/auth";

function safeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function GET(
  request: Request,
  context: { params: Promise<{ key: string }> }
) {
  const { key } = await context.params;
  const expectedKey = await getOwnerSecretKey();

  if (!key || !safeCompare(key, expectedKey)) {
    const denyRes = NextResponse.redirect(new URL("/", request.url));
    denyRes.headers.set("Cache-Control", "no-store");
    return denyRes;
  }

  const secret = await getSessionSecret();
  const token = createSessionToken(secret);

  const res = NextResponse.redirect(new URL("/dashboard", request.url));
  res.headers.set("Cache-Control", "no-store");
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 365 * 24 * 60 * 60,
  });
  return res;
}
