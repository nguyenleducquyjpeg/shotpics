"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Sun,
  Moon,
  LogOut,
  Settings,
  Images,
  CheckCheck,
  Camera,
  Globe,
} from "lucide-react";

export function TopNav({
  studioName = "Shotpics",
  albumCount,
  lockedCount,
}: {
  studioName?: string;
  albumCount?: number;
  lockedCount?: number;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    const saved = localStorage.getItem("shotpics_theme");
    if (saved === "light") {
      setTheme("light");
      document.documentElement.setAttribute("data-theme", "light");
    } else {
      setTheme("dark");
      document.documentElement.removeAttribute("data-theme");
    }
  }, []);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    localStorage.setItem("shotpics_theme", next);
    if (next === "light") {
      document.documentElement.setAttribute("data-theme", "light");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const isAlbums =
    pathname === "/dashboard" || pathname.startsWith("/dashboard/albums");
  const isSettings = pathname === "/dashboard/settings";

  return (
    <header
      className="sticky top-0 z-40 border-b backdrop-blur-xl"
      style={{
        backgroundColor:
          theme === "dark" ? "rgba(11,11,13,0.85)" : "rgba(255,255,255,0.88)",
        borderColor: "var(--border-subtle)",
      }}
    >
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-5 sm:gap-7">
          <Link
            href="/dashboard"
            className="flex items-center gap-2 text-lg font-extrabold tracking-tight"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#e53935] text-white shadow-sm shadow-red-500/30">
              <Camera className="h-4 w-4" />
            </span>
            <span>{studioName}</span>
          </Link>

          <nav
            className="flex items-center gap-1 rounded-full p-1"
            style={{ backgroundColor: "var(--bg-pill)" }}
          >
            <Link
              href="/dashboard"
              className="flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors"
              style={{
                backgroundColor: isAlbums
                  ? "var(--bg-pill-active)"
                  : "transparent",
                color: isAlbums
                  ? "var(--text-primary)"
                  : "var(--text-secondary)",
              }}
            >
              <Images className="h-3.5 w-3.5" />
              <span>Album</span>
            </Link>
            <Link
              href="/dashboard/settings"
              className="flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors"
              style={{
                backgroundColor: isSettings
                  ? "var(--bg-pill-active)"
                  : "transparent",
                color: isSettings
                  ? "var(--text-primary)"
                  : "var(--text-secondary)",
              }}
            >
              <Settings className="h-3.5 w-3.5" />
              <span>Cài đặt</span>
            </Link>
            <Link
              href="/"
              target="_blank"
              className="hidden sm:flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors hover:opacity-100"
              style={{
                color: "var(--text-secondary)",
              }}
              title="Mở trang chủ Portfolio công khai"
            >
              <Globe className="h-3.5 w-3.5" />
              <span>Portfolio</span>
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3">
          {typeof albumCount === "number" && (
            <div
              className="hidden md:flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-subtle)",
                color: "var(--text-secondary)",
              }}
            >
              <span>
                Tổng{" "}
                <strong style={{ color: "var(--text-primary)" }}>
                  {albumCount}
                </strong>{" "}
                album
              </span>
              {typeof lockedCount === "number" && lockedCount > 0 && (
                <>
                  <span className="opacity-30">•</span>
                  <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                    <CheckCheck className="h-3.5 w-3.5" />
                    {lockedCount} đã chốt
                  </span>
                </>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={toggleTheme}
            className="flex h-9 w-9 items-center justify-center rounded-full border transition-colors hover:opacity-90 cursor-pointer"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
              color: "var(--text-secondary)",
            }}
            title={theme === "dark" ? "Chuyển giao diện sáng" : "Chuyển giao diện tối"}
            aria-label="Đổi giao diện sáng tối"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors hover:border-red-500/40 hover:text-red-400 cursor-pointer"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
              color: "var(--text-secondary)",
            }}
            title="Đăng xuất"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Đăng xuất</span>
          </button>
        </div>
      </div>
    </header>
  );
}
