import type { MetadataRoute } from "next";
import {
  DEFAULT_STUDIO_NAME,
  getPublicStudioProfile,
  isDatabaseConfigured,
} from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  let studioName = DEFAULT_STUDIO_NAME;
  if (isDatabaseConfigured()) {
    try {
      const profile = await getPublicStudioProfile();
      studioName = profile.studio_name || DEFAULT_STUDIO_NAME;
    } catch {
      // Fallback cleanly if database is not initialized yet
    }
  }

  return {
    name: `${studioName} — Quản lý & Chọn Ảnh`,
    short_name: studioName.slice(0, 20),
    description: `Quản lý album Google Drive và Portfolio cho ${studioName}`,
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#0b0b0d",
    theme_color: "#0b0b0d",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
