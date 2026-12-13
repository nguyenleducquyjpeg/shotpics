import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import {
  DEFAULT_STUDIO_NAME,
  getPublicStudioProfile,
  isDatabaseConfigured,
} from "@/lib/db";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-sans",
});

export const viewport: Viewport = {
  themeColor: "#0b0b0d",
  width: "device-width",
  initialScale: 1,
};

export async function generateMetadata(): Promise<Metadata> {
  let studioName = DEFAULT_STUDIO_NAME;
  if (isDatabaseConfigured()) {
    try {
      const profile = await getPublicStudioProfile();
      studioName = profile.studio_name || DEFAULT_STUDIO_NAME;
    } catch {
      // Fallback safely during static generation or first-time setup
    }
  }

  return {
    title: `${studioName} — Chọn & Duyệt Ảnh Online`,
    description:
      "Nền tảng gửi album Google Drive cho khách xem, thả tim chọn ảnh và xuất nhanh danh sách file cho Photoshop / Lightroom / Capture One.",
    referrer: "no-referrer",
    appleWebApp: {
      capable: true,
      statusBarStyle: "black-translucent",
      title: studioName,
    },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={plusJakarta.variable} suppressHydrationWarning>
      <body className="min-h-screen antialiased selection:bg-red-500/30 selection:text-white">
        {children}
      </body>
    </html>
  );
}
