"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Plus,
  Search,
  LayoutGrid,
  List,
  HardDrive,
  Heart,
  Lock,
  ExternalLink,
  Copy,
  Sparkles,
  ChevronDown,
  Image as ImageIcon,
  Clock,
  Loader2,
  Globe,
  FolderKanban,
  CheckCircle2,
} from "lucide-react";
import type { AlbumWithStats } from "@/lib/types";
import {
  getClientPhotoUrl,
  handleDriveImageError,
} from "@/lib/client-utils";
import { TopNav } from "./TopNav";
import { CreateAlbumModal } from "./CreateAlbumModal";
import { CoverPickerModal } from "./CoverPickerModal";
import { ToastContainer, type ToastItem } from "./Toast";

type FilterStatus = "all" | "selecting" | "portfolio" | "expiring" | "locked";
type SortOption = "newest" | "oldest" | "most_hearted" | "name_asc";

function isExpiringSoon(expiresAt: string | null): boolean {
  if (!expiresAt) return false;
  const diffMs = new Date(expiresAt).getTime() - Date.now();
  return diffMs > 0 && diffMs <= 7 * 24 * 60 * 60 * 1000;
}

export function DashboardClient({
  initialAlbums,
  studioName,
}: {
  initialAlbums: AlbumWithStats[];
  studioName: string;
}) {
  const [albums, setAlbums] = useState<AlbumWithStats[]>(initialAlbums);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<FilterStatus>("all");
  const [sortBy, setSortBy] = useState<SortOption>("newest");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [modalOpen, setModalOpen] = useState(false);
  const [coverPickerAlbum, setCoverPickerAlbum] =
    useState<AlbumWithStats | null>(null);
  const [creatingDemo, setCreatingDemo] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  function pushToast(type: ToastItem["type"], message: string) {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }

  function dismissToast(id: number) {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }

  async function handleCopyClientLink(e: React.MouseEvent, slug: string) {
    e.preventDefault();
    e.stopPropagation();
    const url = `${window.location.origin}/g/${slug}`;
    try {
      await navigator.clipboard.writeText(url);
      pushToast("success", "Đã copy link gửi khách hàng!");
    } catch {
      pushToast("error", "Không thể copy tự động, hãy mở album để lấy link.");
    }
  }

  async function handleCreateDemoAlbum() {
    setCreatingDemo(true);
    try {
      const res = await fetch("/api/albums", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "demo" }),
      });
      const data = await res.json();
      if (!res.ok) {
        pushToast("error", data.error || "Không thể tạo album mẫu.");
      } else {
        setAlbums((prev) => [data.album, ...prev]);
        pushToast(
          "success",
          "Đã tạo album mẫu 12 ảnh! Bạn có thể bấm vào để xem thử hoặc mở link khách."
        );
      }
    } catch {
      pushToast("error", "Lỗi kết nối máy chủ.");
    } finally {
      setCreatingDemo(false);
    }
  }

  const totalPhotos = useMemo(
    () => albums.reduce((sum, a) => sum + a.photo_count, 0),
    [albums]
  );
  const totalHearted = useMemo(
    () => albums.reduce((sum, a) => sum + a.hearted_count, 0),
    [albums]
  );
  const lockedCount = useMemo(
    () => albums.filter((a) => a.is_locked === 1).length,
    [albums]
  );
  const portfolioCount = useMemo(
    () => albums.filter((a) => a.is_public_portfolio === 1).length,
    [albums]
  );
  const albumsWithHearts = useMemo(
    () => albums.filter((a) => a.hearted_count > 0).length,
    [albums]
  );

  const filteredAlbums = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = albums.filter((album) => {
      if (q) {
        const matchTitle = album.title.toLowerCase().includes(q);
        const matchClient = album.client_name.toLowerCase().includes(q);
        if (!matchTitle && !matchClient) return false;
      }

      if (statusFilter === "locked") return album.is_locked === 1;
      if (statusFilter === "selecting") return album.is_locked === 0;
      if (statusFilter === "portfolio") return album.is_public_portfolio === 1;
      if (statusFilter === "expiring") return isExpiringSoon(album.expires_at);
      return true;
    });

    list = [...list].sort((a, b) => {
      switch (sortBy) {
        case "oldest":
          return a.created_at.localeCompare(b.created_at);
        case "most_hearted":
          return b.hearted_count - a.hearted_count;
        case "name_asc":
          return a.title.localeCompare(b.title, "vi");
        case "newest":
        default:
          return b.created_at.localeCompare(a.created_at);
      }
    });

    return list;
  }, [albums, search, statusFilter, sortBy]);

  return (
    <div className="min-h-screen flex flex-col">
      <TopNav
        studioName={studioName}
        albumCount={albums.length}
        lockedCount={lockedCount}
      />

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-5 sm:py-8 sm:px-6 lg:px-8">
        {/* Header Row - matching Shotpik */}
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">Album</h1>
            <p
              className="mt-1 text-sm"
              style={{ color: "var(--text-secondary)" }}
            >
              {albums.length} album • {totalHearted} ảnh được khách thả tim
              {lockedCount > 0 ? ` • ${lockedCount} album đã chốt` : ""}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Search Box */}
            <div className="relative flex-1 min-w-[220px] sm:w-72 sm:flex-initial">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2"
                style={{ color: "var(--text-muted)" }}
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm album hoặc tên khách hàng"
                className="h-10 w-full rounded-full border pl-10 pr-4 text-sm outline-none transition-colors focus:border-red-500/60"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--text-primary)",
                }}
              />
            </div>

            {/* Sort Select */}
            <div className="relative">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="h-10 appearance-none rounded-full border pl-4 pr-9 text-xs font-medium outline-none cursor-pointer"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--text-primary)",
                }}
                aria-label="Sắp xếp album"
              >
                <option value="newest">Sắp xếp: Mới nhất</option>
                <option value="oldest">Sắp xếp: Cũ nhất</option>
                <option value="most_hearted">Sắp xếp: Nhiều tim nhất</option>
                <option value="name_asc">Sắp xếp: Tên A-Z</option>
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2"
                style={{ color: "var(--text-muted)" }}
              />
            </div>

            {/* Grid / List Toggle */}
            <div
              className="flex h-10 items-center rounded-full border p-1"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className="flex h-8 w-8 items-center justify-center rounded-full transition-colors cursor-pointer"
                style={{
                  backgroundColor:
                    viewMode === "grid"
                      ? "var(--bg-pill-active)"
                      : "transparent",
                  color:
                    viewMode === "grid"
                      ? "var(--text-primary)"
                      : "var(--text-muted)",
                }}
                title="Dạng lưới"
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className="flex h-8 w-8 items-center justify-center rounded-full transition-colors cursor-pointer"
                style={{
                  backgroundColor:
                    viewMode === "list"
                      ? "var(--bg-pill-active)"
                      : "transparent",
                  color:
                    viewMode === "list"
                      ? "var(--text-primary)"
                      : "var(--text-muted)",
                }}
                title="Dạng danh sách"
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* 4 Studio Overview KPI Cards */}
        <section className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4 sm:gap-4">
          <button
            type="button"
            onClick={() => setStatusFilter("all")}
            className="group rounded-2xl border p-4 text-left transition-all hover:border-white/20 cursor-pointer"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor:
                statusFilter === "all"
                  ? "var(--border-strong)"
                  : "var(--border-subtle)",
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className="text-xs font-medium"
                style={{ color: "var(--text-secondary)" }}
              >
                Tổng album
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400">
                <FolderKanban className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2.5 text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums">
              {albums.length}
            </div>
            <p
              className="mt-1 text-[11px] truncate"
              style={{ color: "var(--text-muted)" }}
            >
              {portfolioCount} đang hiện trên Portfolio
            </p>
          </button>

          <div
            className="rounded-2xl border p-4"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className="text-xs font-medium"
                style={{ color: "var(--text-secondary)" }}
              >
                Tổng số ảnh
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
                <ImageIcon className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2.5 text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums">
              {totalPhotos.toLocaleString("vi-VN")}
            </div>
            <p
              className="mt-1 text-[11px] truncate"
              style={{ color: "var(--text-muted)" }}
            >
              Đồng bộ từ Google Drive
            </p>
          </div>

          <button
            type="button"
            onClick={() => setSortBy("most_hearted")}
            className="group rounded-2xl border p-4 text-left transition-all hover:border-red-500/35 cursor-pointer"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className="text-xs font-medium"
                style={{ color: "var(--text-secondary)" }}
              >
                Ảnh được thả tim
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#e53935]/15 text-[#ef4444]">
                <Heart className="h-4 w-4 fill-[#ef4444]" />
              </span>
            </div>
            <div className="mt-2.5 text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums text-red-400">
              {totalHearted.toLocaleString("vi-VN")}
            </div>
            <p
              className="mt-1 text-[11px] truncate"
              style={{ color: "var(--text-muted)" }}
            >
              Từ {albumsWithHearts} album đã có lựa chọn
            </p>
          </button>

          <button
            type="button"
            onClick={() =>
              setStatusFilter(statusFilter === "locked" ? "all" : "locked")
            }
            className="group rounded-2xl border p-4 text-left transition-all hover:border-emerald-500/40 cursor-pointer"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor:
                statusFilter === "locked"
                  ? "rgba(16,185,129,0.5)"
                  : "var(--border-subtle)",
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className="text-xs font-medium"
                style={{ color: "var(--text-secondary)" }}
              >
                Album đã chốt
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2.5 text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums text-emerald-400">
              {lockedCount}
            </div>
            <p
              className="mt-1 text-[11px] truncate"
              style={{ color: "var(--text-muted)" }}
            >
              {albums.length - lockedCount} album đang mở chọn
            </p>
          </button>
        </section>

        {/* Action & Filter Pills Bar - matching Shotpik, single-line scrollable on mobile */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="flex items-center justify-between gap-2 sm:contents">
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-[#e53935] px-5 text-sm font-semibold text-white shadow-lg shadow-red-600/25 transition-all hover:bg-[#ef4444] active:scale-[0.98] cursor-pointer"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              <span>Tạo album</span>
            </button>

            {albums.length === 0 && (
              <button
                type="button"
                disabled={creatingDemo}
                onClick={handleCreateDemoAlbum}
                className="sm:order-3 sm:ml-auto inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors hover:border-red-500/40 cursor-pointer disabled:opacity-60"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--text-secondary)",
                }}
              >
                {creatingDemo ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                )}
                <span>Album mẫu</span>
              </button>
            )}
          </div>

          <div
            className="no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto rounded-full p-1 sm:order-2"
            style={{ backgroundColor: "var(--bg-pill)" }}
          >
            {(
              [
                ["all", "Tất cả"],
                ["selecting", "Đang chọn"],
                ["portfolio", "Trên Portfolio"],
                ["expiring", "Sắp hết hạn"],
                ["locked", "Đã khoá"],
              ] as [FilterStatus, string][]
            ).map(([key, label]) => {
              const active = statusFilter === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setStatusFilter(key)}
                  className="shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer"
                  style={{
                    backgroundColor: active
                      ? "var(--bg-pill-active)"
                      : "transparent",
                    color: active
                      ? "var(--text-primary)"
                      : "var(--text-secondary)",
                  }}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Empty State */}
        {filteredAlbums.length === 0 ? (
          <div
            className="mt-10 flex flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-16 text-center"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-strong)",
            }}
          >
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#e53935]/15 text-[#ef4444]">
              <ImageIcon className="h-7 w-7" />
            </div>
            <h3 className="text-lg font-bold">
              {albums.length === 0
                ? "Chưa có album nào"
                : "Không tìm thấy album phù hợp"}
            </h3>
            <p
              className="mt-1.5 max-w-md text-sm"
              style={{ color: "var(--text-secondary)" }}
            >
              {albums.length === 0
                ? "Dán link thư mục Google Drive để tạo album đầu tiên gửi cho khách chọn ảnh, hoặc tạo nhanh 1 album mẫu để trải nghiệm."
                : "Thử thay đổi từ khoá tìm kiếm hoặc bộ lọc phía trên."}
            </p>
            {albums.length === 0 && (
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#e53935] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#ef4444] cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>Tạo album từ Google Drive</span>
                </button>
                <button
                  type="button"
                  disabled={creatingDemo}
                  onClick={handleCreateDemoAlbum}
                  className="inline-flex items-center gap-1.5 rounded-full border px-5 py-2.5 text-sm font-medium hover:bg-white/5 cursor-pointer"
                  style={{
                    borderColor: "var(--border-strong)",
                    color: "var(--text-primary)",
                  }}
                >
                  <Sparkles className="h-4 w-4 text-amber-400" />
                  <span>Tạo album mẫu xem thử</span>
                </button>
              </div>
            )}
          </div>
        ) : viewMode === "grid" ? (
          /* Spacious 4-column Album Grid + Dashed Add Album Card */
          <div className="mt-7 grid grid-cols-1 gap-x-5 gap-y-7 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredAlbums.map((album) => {
              const coverUrl = album.cover_photo
                ? getClientPhotoUrl(album.cover_photo, 640)
                : null;
              const expiring = isExpiringSoon(album.expires_at);

              return (
                <Link
                  key={album.id}
                  href={`/dashboard/albums/${album.id}`}
                  className="group block focus:outline-none"
                >
                  <div
                    className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border transition-all duration-300 group-hover:border-white/25 group-hover:shadow-xl group-hover:shadow-black/40"
                    style={{
                      backgroundColor: "var(--bg-surface-2)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    {coverUrl && album.cover_photo ? (
                      <img
                        src={coverUrl}
                        alt={album.title}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        onError={(e) =>
                          handleDriveImageError(e, album.cover_photo!, 640)
                        }
                        className="h-full w-full object-cover object-[50%_20%] transition-transform duration-500 group-hover:scale-[1.04]"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center opacity-30">
                        <ImageIcon className="h-10 w-10" />
                      </div>
                    )}

                    {/* Top badges */}
                    <div className="absolute left-2.5 top-2.5 flex flex-wrap items-center gap-1.5">
                      {album.is_public_portfolio === 1 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/90 px-2.5 py-0.5 text-[11px] font-semibold text-white shadow">
                          <Globe className="h-3 w-3" />
                          Portfolio
                        </span>
                      )}
                      {album.is_locked === 1 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/90 px-2.5 py-0.5 text-[11px] font-semibold text-white shadow">
                          <Lock className="h-3 w-3" />
                          Đã chốt
                        </span>
                      )}
                      {expiring && album.is_locked === 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/90 px-2.5 py-0.5 text-[11px] font-semibold text-black shadow">
                          <Clock className="h-3 w-3" />
                          Sắp hết hạn
                        </span>
                      )}
                    </div>

                    {/* Heart badge if client has selected photos */}
                    {album.hearted_count > 0 && (
                      <div className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-black/75 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
                        <Heart className="h-3 w-3 fill-red-500 text-red-500" />
                        <span>
                          {album.max_selections
                            ? `${album.hearted_count}/${album.max_selections}`
                            : album.hearted_count}
                        </span>
                      </div>
                    )}

                    {/* Hover Quick Actions (always accessible on mobile touch screens) */}
                    <div className="absolute inset-x-0 bottom-0 flex items-center justify-end gap-1.5 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-2.5 opacity-100 sm:opacity-0 transition-opacity duration-200 sm:group-hover:opacity-100">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setCoverPickerAlbum(album);
                        }}
                        className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-md hover:bg-white/25 cursor-pointer"
                        title="Đổi ảnh bìa album"
                      >
                        <ImageIcon className="h-3 w-3" />
                        <span>Đổi bìa</span>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleCopyClientLink(e, album.slug)}
                        className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-md hover:bg-white/25 cursor-pointer"
                        title="Copy link gửi khách"
                      >
                        <Copy className="h-3 w-3" />
                        <span>Copy link</span>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          window.open(`/g/${album.slug}`, "_blank");
                        }}
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-md hover:bg-white/25 cursor-pointer"
                        title="Mở trang khách hàng"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Album Meta below card — identical feel to Shotpik */}
                  <div className="mt-2.5 px-0.5">
                    <h3 className="truncate text-[15px] font-bold tracking-tight group-hover:text-[#ef4444] transition-colors">
                      {album.title}
                    </h3>
                    <p
                      className="mt-0.5 text-xs"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      {album.photo_count} ảnh,{" "}
                      <span
                        className={
                          album.hearted_count > 0
                            ? "font-semibold text-red-400"
                            : ""
                        }
                      >
                        {album.hearted_count}
                        {album.max_selections
                          ? `/${album.max_selections}`
                          : ""}{" "}
                        ảnh được thả tim
                      </span>
                    </p>
                    <div
                      className="mt-1 flex items-center gap-1.5 text-[11px]"
                      style={{ color: "var(--text-muted)" }}
                    >
                      <HardDrive className="h-3 w-3" />
                      <span>
                        {album.source === "demo" ? "Album mẫu" : "Google Drive"}
                      </span>
                      {album.client_name && (
                        <>
                          <span>•</span>
                          <span className="truncate">{album.client_name}</span>
                        </>
                      )}
                    </div>
                  </div>
                </Link>
              );
            })}

            {/* Dashed "+ Tạo album mới" Card to keep grid balanced & effortless */}
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="group flex flex-col text-left focus:outline-none cursor-pointer"
            >
              <div
                className="flex aspect-[16/10] w-full flex-col items-center justify-center gap-2.5 rounded-xl border-2 border-dashed transition-all duration-300 group-hover:border-[#e53935]/70 group-hover:bg-[#e53935]/[0.04]"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  borderColor: "var(--border-strong)",
                }}
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#e53935]/15 text-[#ef4444] transition-transform duration-300 group-hover:scale-110 group-hover:bg-[#e53935] group-hover:text-white">
                  <Plus className="h-5 w-5 stroke-[2.5]" />
                </span>
                <div className="text-center px-3">
                  <div className="text-sm font-bold group-hover:text-[#ef4444] transition-colors">
                    Tạo album mới
                  </div>
                  <div
                    className="mt-0.5 text-[11px]"
                    style={{ color: "var(--text-muted)" }}
                  >
                    Dán link thư mục Google Drive
                  </div>
                </div>
              </div>
            </button>
          </div>
        ) : (
          /* List View */
          <div
            className="mt-6 overflow-hidden rounded-2xl border divide-y"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
            }}
          >
            {filteredAlbums.map((album) => {
              const coverUrl = album.cover_photo
                ? getClientPhotoUrl(album.cover_photo, 320)
                : null;
              return (
                <Link
                  key={album.id}
                  href={`/dashboard/albums/${album.id}`}
                  className="flex items-center gap-4 p-3.5 transition-colors hover:bg-white/[0.03]"
                  style={{ borderColor: "var(--border-subtle)" }}
                >
                  <div
                    className="h-14 w-22 shrink-0 overflow-hidden rounded-lg"
                    style={{ backgroundColor: "var(--bg-surface-2)" }}
                  >
                    {coverUrl && album.cover_photo ? (
                      <img
                        src={coverUrl}
                        alt={album.title}
                        referrerPolicy="no-referrer"
                        onError={(e) =>
                          handleDriveImageError(e, album.cover_photo!, 320)
                        }
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center opacity-30">
                        <ImageIcon className="h-5 w-5" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate font-semibold text-sm">
                        {album.title}
                      </span>
                      {album.is_locked === 1 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[11px] font-medium text-emerald-400">
                          <Lock className="h-2.5 w-2.5" />
                          Đã chốt
                        </span>
                      )}
                    </div>
                    <div
                      className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      <span>{album.photo_count} ảnh</span>
                      <span
                        className={
                          album.hearted_count > 0
                            ? "font-medium text-red-400"
                            : ""
                        }
                      >
                        {album.hearted_count}
                        {album.max_selections
                          ? `/${album.max_selections}`
                          : ""}{" "}
                        được thả tim
                      </span>
                      {album.client_name && <span>Khách: {album.client_name}</span>}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => handleCopyClientLink(e, album.slug)}
                    className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium hover:bg-white/10 cursor-pointer"
                    style={{
                      borderColor: "var(--border-subtle)",
                      color: "var(--text-secondary)",
                    }}
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Copy link khách</span>
                  </button>
                </Link>
              );
            })}
          </div>
        )}
      </main>

      <CreateAlbumModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreated={(album, warning) => {
          setAlbums((prev) => [album, ...prev]);
          pushToast(
            "success",
            `Đã tạo album "${album.title}" (${album.photo_count} ảnh)!`
          );
          if (warning) {
            pushToast("info", warning);
          }
        }}
      />

      <CoverPickerModal
        album={coverPickerAlbum}
        onClose={() => setCoverPickerAlbum(null)}
        onUpdated={(updated) => {
          setAlbums((prev) =>
            prev.map((a) => (a.id === updated.id ? updated : a))
          );
          pushToast("success", `Đã đổi ảnh bìa cho album "${updated.title}"!`);
        }}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
