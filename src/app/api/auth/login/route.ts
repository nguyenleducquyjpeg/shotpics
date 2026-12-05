import { NextResponse } from "next/server";

// Password login is intentionally disabled; authentication uses /open/[OWNER_SECRET_KEY] only.
export async function GET() {
  return NextResponse.json({ error: "Not found" }, { status: 404 });
}

export async function POST() {
  return NextResponse.json({ error: "Not found" }, { status: 404 });
}
