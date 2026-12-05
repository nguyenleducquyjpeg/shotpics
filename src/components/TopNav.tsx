"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Sun,
  Moon,
  Settings,
  Images,
  CheckCheck,
  Camera,
  Globe,
} from "lucide-react";

export function TopNav({
  studioName = "Quy Studio",
  albumCount,
  lockedCount,
}: {
  studioName?: string;
  albumCount?: number;
  lockedCount?: number;
}) {
  const pathname = usePathname();
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    try {
      localStorage.setItem("quystudio_owner", "1");
    } catch {
      // ignore
    }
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
    try {
      localStorage.setItem("shotpics_theme", next);
    } catch {
      // ignore
    }
    if (next === "light") {
      document.documentElement.setAttribute("data-theme", "light");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
  }

  const isAlbums =
    pathname === "/dashboard" || pathname.startsWith("/dashboard/albums");
  const isSettings = pathname === "/dashboard/settings";

  const navItems = (
    <>
      <Link
        href="/dashboard"
        className="flex flex-1 sm:flex-initial items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 sm:px-3.5 py-1.5 text-xs sm:text-sm font-medium transition-colors"
        style={{
          backgroundColor: isAlbums ? "var(--bg-pill-active)" : "transparent",
          color: isAlbums ? "var(--text-primary)" : "var(--text-secondary)",
        }}
      >
        <Images className="h-3.5 w-3.5 shrink-0" />
        <span>Album</span>
      </Link>
      <Link
        href="/dashboard/settings"
        className="flex flex-1 sm:flex-initial items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 sm:px-3.5 py-1.5 text-xs sm:text-sm font-medium transition-colors"
        style={{
          backgroundColor: isSettings ? "var(--bg-pill-active)" : "transparent",
          color: isSettings ? "var(--text-primary)" : "var(--text-secondary)",
        }}
      >
        <Settings className="h-3.5 w-3.5 shrink-0" />
        <span>Cài đặt</span>
      </Link>
      <Link
        href="/"
        className="flex flex-1 sm:flex-initial items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 sm:px-3.5 py-1.5 text-xs sm:text-sm font-medium transition-colors hover:opacity-100"
        style={{
          color: "var(--text-secondary)",
        }}
        title="Chuyển sang trang chủ Portfolio"
      >
        <Globe className="h-3.5 w-3.5 shrink-0" />
        <span>Portfolio</span>
      </Link>
    </>
  );

  return (
    <header
      className="sticky top-0 z-40 border-b backdrop-blur-xl"
      style={{
        backgroundColor:
          theme === "dark" ? "rgba(11,11,13,0.88)" : "rgba(255,255,255,0.9)",
        borderColor: "var(--border-subtle)",
      }}
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        {/* Main Row */}
        <div className="flex h-14 sm:h-16 items-center justify-between gap-3">
          <div className="flex items-center gap-5 sm:gap-7 min-w-0">
            <Link
              href="/dashboard"
              className="flex items-center gap-2 text-base sm:text-lg font-extrabold tracking-tight whitespace-nowrap shrink-0"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#e53935] text-white shadow-sm shadow-red-500/30">
                <Camera className="h-4 w-4" />
              </span>
              <span className="truncate">{studioName}</span>
            </Link>

            {/* Desktop inline nav */}
            <nav
              className="hidden sm:flex items-center gap-1 rounded-full p-1"
              style={{ backgroundColor: "var(--bg-pill)" }}
            >
              {navItems}
            </nav>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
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
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors hover:opacity-90 cursor-pointer"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-subtle)",
                color: "var(--text-secondary)",
              }}
              title={
                theme === "dark" ? "Chuyển giao diện sáng" : "Chuyển giao diện tối"
              }
              aria-label="Đổi giao diện sáng tối"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile full-width 3-tab bar (fits 100% cleanly on every phone width!) */}
        <div className="pb-2.5 sm:hidden">
          <nav
            className="flex w-full items-center gap-1 rounded-full p-1"
            style={{ backgroundColor: "var(--bg-pill)" }}
          >
            {navItems}
          </nav>
        </div>
      </div>
    </header>
  );
}
