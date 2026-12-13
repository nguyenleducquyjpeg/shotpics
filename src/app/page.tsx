import Link from "next/link";
import type { Metadata } from "next";
import {
  Camera,
  ArrowRight,
  Images,
  Phone,
  MessageCircle,
  Sparkles,
  GraduationCap,
  Heart,
  Users,
  Aperture,
  CheckCircle2,
} from "lucide-react";
import {
  DEFAULT_STUDIO_NAME,
  getPublicStudioProfile,
  isAdminAuthenticated,
  isDatabaseConfigured,
  listPublicPortfolioAlbums,
  listPublicPortfolioShowcasePhotos,
} from "@/lib/db";
import { getClientPhotoUrl } from "@/lib/client-utils";
import { SetupGuideScreen } from "@/components/SetupGuideScreen";
import { LayoutDashboard } from "lucide-react";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  if (!isDatabaseConfigured()) {
    return {
      title: `${DEFAULT_STUDIO_NAME} — Thiết lập ban đầu`,
      description: "Hoàn tất kết nối Database Turso để bắt đầu sử dụng.",
    };
  }
  const profile = await getPublicStudioProfile();
  return {
    title: `${profile.studio_name} — Portfolio`,
    description: profile.studio_tagline || profile.studio_bio,
  };
}

function normalizeUrl(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return "";
  if (/^(javascript|data|vbscript):/i.test(trimmed)) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function normalizeZaloUrl(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return "";
  if (/^(javascript|data|vbscript):/i.test(trimmed)) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length >= 8) return `https://zalo.me/${digits}`;
  return `https://zalo.me/${encodeURIComponent(trimmed)}`;
}

const SERVICES = [
  {
    icon: GraduationCap,
    title: "Tốt nghiệp & Kỷ yếu",
    desc: "Chụp cá nhân, nhóm bạn thân, ngoại cảnh trường học với ánh sáng tự nhiên và bắt trọn cảm xúc ngày ra trường.",
  },
  {
    icon: Aperture,
    title: "Chân dung & Concept",
    desc: "Nàng thơ, đời thường, thời trang, lookbook cá nhân — tư vấn tạo dáng tận tình để lên hình tự nhiên nhất.",
  },
  {
    icon: Heart,
    title: "Pre-Wedding & Couple",
    desc: "Kể lại câu chuyện tình yêu bằng gam màu điện ảnh, nhẹ nhàng, không gượng gạo theo phong cách riêng của cặp đôi.",
  },
  {
    icon: Users,
    title: "Sự kiện & Phóng sự",
    desc: "Ghi lại đầy đủ những khoảnh khắc đáng nhớ tại lễ tốt nghiệp, tiệc gia đình, workshop hay sự kiện doanh nghiệp.",
  },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Tư vấn & Đặt lịch",
    desc: "Trao đổi concept, trang phục, khung giờ ánh sáng đẹp và địa điểm phù hợp nhất với bạn.",
  },
  {
    step: "02",
    title: "Buổi chụp thoải mái",
    desc: "Hướng dẫn tạo dáng tự nhiên từng góc mặt, không khí vui vẻ để bạn tự tin trước ống kính.",
  },
  {
    step: "03",
    title: "Thả tim chọn ảnh online",
    desc: "Nhận link album riêng tư ngay sau buổi chụp, xem và thả tim chọn những tấm ưng ý ngay trên điện thoại.",
  },
  {
    step: "04",
    title: "Hậu kỳ & Bàn giao",
    desc: "Chỉnh màu & retouch chỉn chu từng tấm ảnh đã chọn, bàn giao file chất lượng cao sắc nét.",
  },
];

export default async function PortfolioHomePage() {
  if (!isDatabaseConfigured()) {
    return <SetupGuideScreen />;
  }

  const [profile, albums, showcasePhotos, isOwner] = await Promise.all([
    getPublicStudioProfile(),
    listPublicPortfolioAlbums(),
    listPublicPortfolioShowcasePhotos(20),
    isAdminAuthenticated(),
  ]);

  // Ensure enough slides for a seamless infinite marquee loop
  let marqueeSlides = showcasePhotos;
  if (marqueeSlides.length > 0 && marqueeSlides.length < 6) {
    const repeated = [];
    while (repeated.length < 8) {
      repeated.push(...marqueeSlides);
    }
    marqueeSlides = repeated.slice(0, 8);
  }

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

          <nav className="flex items-center gap-3 sm:gap-6">
            <a
              href="#albums"
              className="text-xs sm:text-sm font-medium text-zinc-300 hover:text-white transition-colors"
            >
              Bộ ảnh
            </a>
            <a
              href="#services"
              className="hidden sm:inline text-sm font-medium text-zinc-300 hover:text-white transition-colors"
            >
              Dịch vụ
            </a>
            <a
              href="#process"
              className="hidden md:inline text-sm font-medium text-zinc-300 hover:text-white transition-colors"
            >
              Quy trình
            </a>
            {hasAnyContact && (
              <a
                href="#contact"
                className="text-xs sm:text-sm font-medium text-zinc-300 hover:text-white transition-colors"
              >
                Liên hệ
              </a>
            )}
            {isOwner && (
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

      {/* Hero Section with Seamless Sliding Filmstrip Background */}
      <section className="relative overflow-hidden border-b border-white/10 min-h-[540px] sm:min-h-[600px] flex items-center">
        {marqueeSlides.length > 0 ? (
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="animate-portfolio-marquee h-full flex items-stretch gap-3 opacity-65">
              {[0, 1].map((dup) => (
                <div key={dup} className="flex h-full shrink-0 gap-3">
                  {marqueeSlides.map((photo, idx) => (
                    <div
                      key={`${dup}-${photo.id}-${idx}`}
                      className="relative h-full w-[240px] sm:w-[320px] lg:w-[380px] shrink-0 overflow-hidden bg-[#141418]"
                    >
                      <img
                        src={getClientPhotoUrl(photo, 900)}
                        alt=""
                        aria-hidden="true"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover object-[50%_20%]"
                      />
                    </div>
                  ))}
                </div>
              ))}
            </div>
            {/* Cinematic editorial overlays so text pops while photos stay lively */}
            <div className="absolute inset-0 bg-gradient-to-r from-[#09090b] via-[#09090b]/80 to-[#09090b]/35" />
            <div className="absolute inset-0 bg-gradient-to-b from-[#09090b]/60 via-transparent to-[#09090b]" />
          </div>
        ) : (
          <div
            className="pointer-events-none absolute -top-40 left-1/2 h-[480px] w-[760px] -translate-x-1/2 rounded-full opacity-20 blur-[130px]"
            style={{
              background: "radial-gradient(circle, #e53935 0%, transparent 70%)",
            }}
          />
        )}

        <div className="relative mx-auto w-full max-w-[1360px] px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/45 px-3.5 py-1 text-xs font-semibold tracking-wide text-zinc-200 backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 text-[#ef4444]" />
              <span>Photography Portfolio</span>
            </div>

            <h1 className="mt-5 text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-[1.08] drop-shadow-sm">
              {profile.studio_name}
            </h1>

            <p className="mt-4 text-lg sm:text-2xl font-medium text-zinc-100">
              {profile.studio_tagline}
            </p>

            {profile.studio_bio && (
              <p className="mt-4 max-w-xl text-sm sm:text-base leading-relaxed text-zinc-300">
                {profile.studio_bio}
              </p>
            )}

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href="#albums"
                className="inline-flex items-center gap-2 rounded-full bg-[#e53935] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-red-600/30 hover:bg-[#ef4444] transition-all"
              >
                <span>Khám phá bộ ảnh</span>
                <ArrowRight className="h-4 w-4" />
              </a>

              {zaloUrl ? (
                <a
                  href={zaloUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/40 px-6 py-3 text-sm font-semibold text-white hover:bg-white/15 backdrop-blur-md transition-all"
                >
                  <MessageCircle className="h-4 w-4 text-sky-400" />
                  <span>Nhắn Zalo đặt lịch</span>
                </a>
              ) : hasAnyContact ? (
                <a
                  href="#contact"
                  className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/40 px-6 py-3 text-sm font-semibold text-white hover:bg-white/15 backdrop-blur-md transition-all"
                >
                  <span>Liên hệ đặt lịch</span>
                </a>
              ) : null}
            </div>

            {/* Trust Highlights Strip */}
            <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-xs text-zinc-300/90">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                Chọn ảnh online nhanh gọn
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                Hỗ trợ hướng dẫn tạo dáng
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                Trả ảnh đúng hẹn, sắc nét
              </span>
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 sm:px-6 lg:px-8">
        {/* Featured Portfolio Albums */}
        <section id="albums" className="py-16 sm:py-20">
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
                {isOwner
                  ? "Bạn chưa bật hiển thị album nào lên Portfolio. Vào trang quản lý để tạo album đầu tiên và bật \"Đưa lên Portfolio\" nhé."
                  : "Các bộ ảnh nổi bật của studio sẽ sớm được đăng tải tại đây."}
              </p>
              {isOwner && (
                <Link
                  href="/dashboard"
                  className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#e53935] px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-red-600/25 hover:bg-[#ef4444] transition-colors"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  <span>Vào Quản lý Album</span>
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
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover object-[50%_20%] transition-transform duration-700 group-hover:scale-[1.06]"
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
        </section>

        {/* Services Section */}
        <section
          id="services"
          className="border-t border-white/10 py-16 sm:py-20"
        >
          <div className="mb-10 max-w-xl">
            <p className="text-xs font-bold uppercase tracking-widest text-[#ef4444]">
              Dịch vụ chụp ảnh
            </p>
            <h2 className="mt-1.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Phong cách đa dạng, chỉn chu từng khung hình
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {SERVICES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-white/10 bg-[#121216] p-6 transition-colors hover:border-white/20"
                >
                  <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-[#e53935]/15 text-[#ef4444]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-bold text-white">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* 4-Step Client Workflow */}
        <section
          id="process"
          className="border-t border-white/10 py-16 sm:py-20"
        >
          <div className="mb-10 max-w-xl">
            <p className="text-xs font-bold uppercase tracking-widest text-[#ef4444]">
              Quy trình làm việc
            </p>
            <h2 className="mt-1.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Nhanh gọn từ lúc đặt lịch đến khi nhận ảnh
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {WORKFLOW_STEPS.map((w) => (
              <div
                key={w.step}
                className="relative rounded-2xl border border-white/10 bg-[#121216] p-6"
              >
                <span className="font-mono text-2xl font-extrabold text-[#e53935]/80">
                  {w.step}
                </span>
                <h3 className="mt-3 text-base font-bold text-white">
                  {w.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                  {w.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Contact / Booking Section */}
        {hasAnyContact && (
          <section
            id="contact"
            className="mb-20 rounded-3xl border border-white/10 bg-gradient-to-br from-[#18181f] to-[#101014] p-8 sm:p-12"
          >
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-widest text-[#ef4444]">
                Booking &amp; Liên hệ
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold text-white">
                Đặt lịch chụp cùng {profile.studio_name}
              </h2>
              <p className="mt-2 text-sm text-zinc-400">
                Nhắn tin trực tiếp để nhận báo giá chi tiết và tư vấn concept phù hợp nhất cho bộ ảnh của bạn.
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

      {/* Footer */}
      <footer className="border-t border-white/10 py-6">
        <div className="mx-auto flex max-w-[1360px] items-center justify-center px-4 sm:px-6 lg:px-8 text-xs text-zinc-500">
          <span>
            © {new Date().getFullYear()} {profile.studio_name}. All rights reserved.
          </span>
        </div>
      </footer>
    </div>
  );
}
