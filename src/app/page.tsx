import Link from "next/link";
import type { Metadata } from "next";
import {
  Camera,
  ArrowRight,
  Images,
  Phone,
  MessageCircle,
  Lock,
  Sparkles,
  LayoutDashboard,
} from "lucide-react";
import {
  getPublicStudioProfile,
  isAdminAuthenticated,
  listPublicPortfolioAlbums,
} from "@/lib/db";
import { getClientPhotoUrl } from "@/lib/client-utils";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const profile = await getPublicStudioProfile();
  return {
    title: `${profile.studio_name} — Portfolio`,
    description: profile.studio_tagline || profile.studio_bio,
  };
}

function normalizeUrl(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function normalizeZaloUrl(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length >= 8) return `https://zalo.me/${digits}`;
  return `https://zalo.me/${trimmed}`;
}

export default async function PortfolioHomePage() {
  const [profile, albums, isAdmin] = await Promise.all([
    getPublicStudioProfile(),
    listPublicPortfolioAlbums(),
    isAdminAuthenticated(),
  ]);

  const heroCover = albums.find((a) => a.cover_photo)?.cover_photo ?? null;
  const heroBgUrl = heroCover ? getClientPhotoUrl(heroCover, 1800) : null;

  const zaloUrl = normalizeZaloUrl(profile.contact_zalo);
  const fbUrl = normalizeUrl(profile.contact_facebook);
  const igUrl = normalizeUrl(profile.contact_instagram);
  const phoneDigits = profile.contact_phone.replace(/\s+/g, "");
  const hasAnyContact = Boolean(
    zaloUrl || fbUrl || igUrl || profile.contact_phone
  );

  return (
    <div className="min-h-screen bg-[#09090b] text-[#f5f5f7] flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#09090b]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-lg font-extrabold tracking-tight"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#e53935] text-white shadow-md shadow-red-600/25">
              <Camera className="h-4 w-4" />
            </span>
            <span>{profile.studio_name}</span>
          </Link>

          <nav className="flex items-center gap-2 sm:gap-5">
            <a
              href="#albums"
              className="text-xs sm:text-sm font-medium text-zinc-300 hover:text-white transition-colors"
            >
              Bộ ảnh
            </a>
            {hasAnyContact && (
              <a
                href="#contact"
                className="text-xs sm:text-sm font-medium text-zinc-300 hover:text-white transition-colors"
              >
                Liên hệ
              </a>
            )}
            {isAdmin && (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#e53935] px-3.5 py-1.5 text-xs font-semibold text-white shadow-md shadow-red-600/25 hover:bg-[#ef4444] transition-colors"
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                <span>Quản lý Album</span>
              </Link>
            )}
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-white/10">
        {heroBgUrl ? (
          <div className="absolute inset-0">
            <img
              src={heroBgUrl}
              alt={profile.studio_name}
              className="h-full w-full object-cover opacity-30 scale-105 blur-[2px]"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#09090b]/60 via-[#09090b]/75 to-[#09090b]" />
          </div>
        ) : (
          <div
            className="pointer-events-none absolute -top-40 left-1/2 h-[480px] w-[760px] -translate-x-1/2 rounded-full opacity-20 blur-[130px]"
            style={{
              background: "radial-gradient(circle, #e53935 0%, transparent 70%)",
            }}
          />
        )}

        <div className="relative mx-auto max-w-[1360px] px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1 text-xs font-semibold tracking-wide text-zinc-200 backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 text-[#ef4444]" />
              <span>Photography Portfolio</span>
            </div>

            <h1 className="mt-5 text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-[1.1]">
              {profile.studio_name}
            </h1>

            <p className="mt-4 text-lg sm:text-2xl font-medium text-zinc-200">
              {profile.studio_tagline}
            </p>

            {profile.studio_bio && (
              <p className="mt-4 max-w-2xl text-sm sm:text-base leading-relaxed text-zinc-400">
                {profile.studio_bio}
              </p>
            )}

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href="#albums"
                className="inline-flex items-center gap-2 rounded-full bg-[#e53935] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-red-600/25 hover:bg-[#ef4444] transition-all"
              >
                <span>Khám phá bộ ảnh</span>
                <ArrowRight className="h-4 w-4" />
              </a>

              {zaloUrl ? (
                <a
                  href={zaloUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-6 py-3 text-sm font-semibold text-white hover:bg-white/10 backdrop-blur-md transition-all"
                >
                  <MessageCircle className="h-4 w-4 text-sky-400" />
                  <span>Nhắn Zalo đặt lịch</span>
                </a>
              ) : hasAnyContact ? (
                <a
                  href="#contact"
                  className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-6 py-3 text-sm font-semibold text-white hover:bg-white/10 backdrop-blur-md transition-all"
                >
                  <span>Liên hệ đặt lịch</span>
                </a>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      {/* Featured Portfolio Albums */}
      <main
        id="albums"
        className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-14 sm:px-6 sm:py-20 lg:px-8"
      >
        <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#ef4444]">
              Selected Works
            </p>
            <h2 className="mt-1.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Bộ ảnh nổi bật
            </h2>
          </div>
          {albums.length > 0 && (
            <span className="text-xs font-medium text-zinc-400">
              {albums.length} bộ ảnh tiêu biểu
            </span>
          )}
        </div>

        {albums.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/15 bg-[#121216] px-6 py-20 text-center">
            <Images className="mx-auto h-10 w-10 text-zinc-600 mb-3" />
            <h3 className="text-base font-bold text-white">
              Bộ sưu tập đang được cập nhật
            </h3>
            <p className="mt-1.5 max-w-md mx-auto text-sm text-zinc-400">
              {isAdmin
                ? 'Vào Quản lý Album và bật nút "Đưa lên Portfolio" ở bất kỳ album nào để hiển thị công khai tại đây.'
                : "Các bộ ảnh nổi bật của studio sẽ sớm được đăng tải tại đây."}
            </p>
            {isAdmin && (
              <Link
                href="/dashboard"
                className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#e53935] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#ef4444]"
              >
                <LayoutDashboard className="h-4 w-4" />
                <span>Mở Quản lý Album</span>
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {albums.map((album) => {
              const coverUrl = album.cover_photo
                ? getClientPhotoUrl(album.cover_photo, 960)
                : null;
              return (
                <Link
                  key={album.id}
                  href={`/p/${album.slug}`}
                  className="group relative block overflow-hidden rounded-2xl border border-white/10 bg-[#141418] transition-all duration-300 hover:border-white/25 hover:shadow-2xl hover:shadow-black/60"
                >
                  <div className="relative aspect-[16/11] w-full overflow-hidden bg-[#1a1a20]">
                    {coverUrl ? (
                      <img
                        src={coverUrl}
                        alt={album.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.06]"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center opacity-25">
                        <Images className="h-10 w-10" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />

                    <div className="absolute inset-x-0 bottom-0 p-5">
                      <h3 className="text-lg font-bold tracking-tight text-white group-hover:text-red-300 transition-colors">
                        {album.title}
                      </h3>
                      <div className="mt-1.5 flex items-center justify-between text-xs text-zinc-300">
                        <span className="inline-flex items-center gap-1.5">
                          <Images className="h-3.5 w-3.5 text-zinc-400" />
                          {album.photo_count} ảnh
                        </span>
                        <span className="inline-flex items-center gap-1 font-semibold text-white opacity-80 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all">
                          <span>Xem bộ ảnh</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        {/* Contact / Booking Section */}
        {hasAnyContact && (
          <section
            id="contact"
            className="mt-20 rounded-3xl border border-white/10 bg-gradient-to-br from-[#16161c] to-[#101014] p-8 sm:p-12"
          >
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-widest text-[#ef4444]">
                Booking &amp; Liên hệ
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold text-white">
                Đặt lịch chụp cùng {profile.studio_name}
              </h2>
              <p className="mt-2 text-sm text-zinc-400">
                Nhắn tin trực tiếp để nhận báo giá và tư vấn concept phù hợp nhất cho bộ ảnh của bạn.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                {zaloUrl && (
                  <a
                    href={zaloUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-full bg-sky-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-400 transition-colors"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>Nhắn Zalo</span>
                  </a>
                )}

                {profile.contact_phone && (
                  <a
                    href={`tel:${phoneDigits}`}
                    className="inline-flex items-center gap-2 rounded-full bg-[#e53935] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#ef4444] transition-colors"
                  >
                    <Phone className="h-4 w-4" />
                    <span>{profile.contact_phone}</span>
                  </a>
                )}

                {fbUrl && (
                  <a
                    href={fbUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10 transition-colors"
                  >
                    <span>Facebook</span>
                  </a>
                )}

                {igUrl && (
                  <a
                    href={igUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10 transition-colors"
                  >
                    <span>Instagram</span>
                  </a>
                )}
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Footer with discreet Admin link */}
      <footer className="border-t border-white/10 py-6">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 text-xs text-zinc-500">
          <span>
            © {new Date().getFullYear()} {profile.studio_name}. All rights reserved.
          </span>
          <Link
            href={isAdmin ? "/dashboard" : "/login"}
            className="inline-flex items-center gap-1 text-zinc-500 hover:text-zinc-300 transition-colors"
          >
            <Lock className="h-3 w-3" />
            <span>{isAdmin ? "Quản lý" : "Admin"}</span>
          </Link>
        </div>
      </footer>
    </div>
  );
}
