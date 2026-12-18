"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Heart,
  Lock,
  CheckCircle2,
  Camera,
  Sparkles,
  X,
  Loader2,
  Images,
  Download,
} from "lucide-react";
import type { Photo, WorkflowStatus } from "@/lib/types";
import {
  getClientPhotoDownloadUrl,
  getClientPhotoUrl,
  handleDriveImageError,
} from "@/lib/client-utils";
import { PhotoLightbox } from "./PhotoLightbox";
import { MasonryGrid } from "./MasonryGrid";
import { PaginationBar } from "./PaginationBar";
import { ToastContainer, type ToastItem } from "./Toast";

const PAGE_SIZE = 36;

export interface PublicAlbumInfo {
  id: string;
  slug: string;
  title: string;
  client_name: string;
  max_selections: number | null;
  is_locked: number;
  locked_at: string | null;
  locked_by: "client" | "photographer" | null;
  expires_at: string | null;
  allow_download: number;
  workflow_status: WorkflowStatus;
  photo_count: number;
  edited_count: number;
  hearted_count: number;
  cover_photo: {
    id: string;
    drive_file_id: string;
    direct_url: string | null;
    filename: string;
  } | null;
}

export function ClientGalleryView({
  studioName,
  initialAlbum,
  initialPhotos,
}: {
  studioName: string;
  initialAlbum: PublicAlbumInfo;
  initialPhotos: Photo[];
}) {
  const [album, setAlbum] = useState<PublicAlbumInfo>(initialAlbum);
  const [photos, setPhotos] = useState<Photo[]>(initialPhotos);

  const originalPhotos = useMemo(
    () => photos.filter((p) => p.category !== "edited"),
    [photos]
  );
  const editedPhotos = useMemo(
    () => photos.filter((p) => p.category === "edited"),
    [photos]
  );

  const hasEditedPhotos = editedPhotos.length > 0;
  const [activeTab, setActiveTab] = useState<"original" | "edited">(() => {
    const initialEditedCount = initialPhotos.filter(
      (p) => p.category === "edited"
    ).length;
    if (
      initialEditedCount > 0 &&
      (initialAlbum.workflow_status === "delivered" ||
        initialAlbum.is_locked === 1)
    ) {
      return "edited";
    }
    return "original";
  });
  const [filter, setFilter] = useState<"all" | "hearted">("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [locking, setLocking] = useState(false);
  const [poppingId, setPoppingId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const galleryTopRef = useRef<HTMLDivElement>(null);

  const isEditedTab = activeTab === "edited" && hasEditedPhotos;
  const storageKey = `shotpics_page_${initialAlbum.slug}`;

  // Restore last viewed page for original photos so clients never have to scroll from the start again
  useEffect(() => {
    if (isEditedTab) return;
    try {
      const saved = Number(localStorage.getItem(storageKey) || "1");
      const maxPages = Math.max(1, Math.ceil(originalPhotos.length / PAGE_SIZE));
      if (Number.isInteger(saved) && saved >= 1 && saved <= maxPages) {
        setCurrentPage(saved);
      }
    } catch {
      // ignore storage errors
    }
  }, [storageKey, originalPhotos.length, isEditedTab]);

  function pushToast(type: ToastItem["type"], message: string) {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }

  const isExpired = useMemo(() => {
    if (!album.expires_at) return false;
    const expiryEnd = new Date(
      album.expires_at.length === 10
        ? `${album.expires_at}T23:59:59+07:00`
        : album.expires_at
    );
    return !Number.isNaN(expiryEnd.getTime()) && Date.now() > expiryEnd.getTime();
  }, [album.expires_at]);

  const isLocked = album.is_locked === 1 || isExpired;

  const heartedPhotos = useMemo(
    () => originalPhotos.filter((p) => p.is_hearted === 1),
    [originalPhotos]
  );

  const visiblePhotos = useMemo(() => {
    if (isEditedTab) return editedPhotos;
    return filter === "hearted" ? heartedPhotos : originalPhotos;
  }, [isEditedTab, editedPhotos, filter, heartedPhotos, originalPhotos]);

  const totalPages = Math.max(1, Math.ceil(visiblePhotos.length / PAGE_SIZE));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);

  const pagedPhotos = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return visiblePhotos.slice(start, start + PAGE_SIZE);
  }, [visiblePhotos, safePage]);

  function handlePageChange(nextPage: number) {
    const clamped = Math.min(Math.max(1, nextPage), totalPages);
    setCurrentPage(clamped);
    if (!isEditedTab && filter === "all") {
      try {
        localStorage.setItem(storageKey, String(clamped));
      } catch {
        // ignore
      }
    }
    if (galleryTopRef.current) {
      galleryTopRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function handleTabChange(nextTab: "original" | "edited") {
    setActiveTab(nextTab);
    setLightboxIndex(null);
    if (nextTab === "edited") {
      setCurrentPage(1);
    } else {
      try {
        const saved = Number(localStorage.getItem(storageKey) || "1");
        const maxAllPages = Math.max(
          1,
          Math.ceil(originalPhotos.length / PAGE_SIZE)
        );
        setCurrentPage(
          filter === "all" &&
            Number.isInteger(saved) &&
            saved >= 1 &&
            saved <= maxAllPages
            ? saved
            : 1
        );
      } catch {
        setCurrentPage(1);
      }
    }
  }

  function handleFilterChange(nextFilter: "all" | "hearted") {
    setFilter(nextFilter);
    if (nextFilter === "hearted") {
      setCurrentPage(1);
    } else {
      try {
        const saved = Number(localStorage.getItem(storageKey) || "1");
        const maxAllPages = Math.max(
          1,
          Math.ceil(originalPhotos.length / PAGE_SIZE)
        );
        setCurrentPage(
          Number.isInteger(saved) && saved >= 1 && saved <= maxAllPages
            ? saved
            : 1
        );
      } catch {
        setCurrentPage(1);
      }
    }
  }

  function handleLightboxNavigate(nextGlobalIndex: number) {
    setLightboxIndex(nextGlobalIndex);
    const syncedPage = Math.floor(nextGlobalIndex / PAGE_SIZE) + 1;
    if (syncedPage !== safePage) {
      setCurrentPage(syncedPage);
      if (!isEditedTab && filter === "all") {
        try {
          localStorage.setItem(storageKey, String(syncedPage));
        } catch {
          // ignore
        }
      }
    }
  }

  const progressPercent = album.max_selections
    ? Math.min(100, Math.round((heartedPhotos.length / album.max_selections) * 100))
    : 0;

  const reachedLimit =
    album.max_selections !== null &&
    heartedPhotos.length >= album.max_selections;

  async function handleToggleHeart(photo: Photo) {
    if (isLocked) {
      pushToast(
        "info",
        isExpired && album.is_locked !== 1
          ? "Album đã hết hạn chọn ảnh. Hãy liên hệ nhiếp ảnh gia nếu bạn cần gia hạn."
          : "Danh sách ảnh đã được chốt và khoá. Hãy liên hệ nhiếp ảnh gia nếu bạn cần thay đổi."
      );
      return;
    }

    const prevHearted = photo.is_hearted === 1;
    const nextHearted = !prevHearted;

    if (
      nextHearted &&
      album.max_selections !== null &&
      heartedPhotos.length >= album.max_selections
    ) {
      pushToast(
        "error",
        `Bạn đã chọn đủ tối đa ${album.max_selections} ảnh! Hãy bỏ tim một ảnh khác nếu muốn đổi.`
      );
      return;
    }

    if (nextHearted) {
      setPoppingId(photo.id);
      setTimeout(() => setPoppingId(null), 320);
    }

    setPhotos((prev) =>
      prev.map((p) =>
        p.id === photo.id ? { ...p, is_hearted: nextHearted ? 1 : 0 } : p
      )
    );

    try {
      const res = await fetch(`/api/public/albums/${album.slug}/heart`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          photoId: photo.id,
          hearted: nextHearted,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPhotos((prev) =>
          prev.map((p) =>
            p.id === photo.id ? { ...p, is_hearted: prevHearted ? 1 : 0 } : p
          )
        );
        if (data.code === "LOCKED") {
          setAlbum((prev) => ({ ...prev, is_locked: 1 }));
        }
        pushToast("error", data.error || "Không thể thả tim ảnh này.");
        return;
      }

      setAlbum((prev) => ({
        ...prev,
        hearted_count: data.hearted_count,
      }));
    } catch {
      setPhotos((prev) =>
        prev.map((p) =>
          p.id === photo.id ? { ...p, is_hearted: prevHearted ? 1 : 0 } : p
        )
      );
      pushToast("error", "Mất kết nối mạng, vui lòng thử lại.");
    }
  }

  async function handleConfirmLock() {
    setLocking(true);
    try {
      const res = await fetch(`/api/public/albums/${album.slug}/lock`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        pushToast("error", data.error || "Không thể chốt danh sách.");
        setLocking(false);
        return;
      }
      setAlbum((prev) => ({
        ...prev,
        is_locked: 1,
        locked_at: data.album?.locked_at || new Date().toISOString(),
        locked_by: "client",
      }));
      setConfirmOpen(false);
      pushToast(
        "success",
        `Đã chốt thành công ${heartedPhotos.length} ảnh! Nhiếp ảnh gia đã nhận được danh sách của bạn.`
      );
    } catch {
      pushToast("error", "Lỗi kết nối máy chủ.");
    } finally {
      setLocking(false);
    }
  }

  // Lightweight 800px cover without heavy GPU blur-sm so iOS Safari uses minimal RAM
  const coverUrl = album.cover_photo
    ? getClientPhotoUrl(album.cover_photo, 800)
    : null;

  return (
    <div className="min-h-screen bg-[#0b0b0d] text-[#f5f5f7]">
      {/* Hero Cover Banner */}
      <section className="relative overflow-hidden border-b border-white/10">
        {coverUrl && album.cover_photo && (
          <div className="absolute inset-0">
            <img
              src={coverUrl}
              alt={album.title}
              decoding="async"
              referrerPolicy="no-referrer"
              onError={(e) =>
                handleDriveImageError(e, album.cover_photo!, 800)
              }
              className="h-full w-full object-cover object-[50%_20%] opacity-25"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/65 via-[#0b0b0d]/80 to-[#0b0b0d]" />
          </div>
        )}

        <div className="relative mx-auto max-w-[1440px] px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-white/70">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#e53935] text-white">
              <Camera className="h-3.5 w-3.5" />
            </span>
            <span>{studioName}</span>
          </div>

          <h1 className="mt-3 text-2xl sm:text-5xl font-extrabold tracking-tight text-white">
            {album.title}
          </h1>

          <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-white/75">
            {album.client_name && (
              <span>
                Dành cho <strong className="text-white">{album.client_name}</strong>
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <Images className="h-4 w-4 text-white/60" />
              {originalPhotos.length} ảnh gốc
            </span>
            {hasEditedPhotos && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-3 py-0.5 text-xs font-semibold text-emerald-300">
                <Sparkles className="h-3.5 w-3.5" />
                {editedPhotos.length} ảnh đã chỉnh sửa
              </span>
            )}
            {album.max_selections && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-0.5 text-xs font-medium text-white">
                <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                Gói chụp chọn tối đa {album.max_selections} ảnh
              </span>
            )}
          </div>

          {hasEditedPhotos && isEditedTab ? (
            <div className="mt-4 inline-flex items-center gap-2.5 rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-4 py-2.5 text-sm text-emerald-300">
              <Sparkles className="h-4 w-4 shrink-0" />
              <span>
                <strong>Bộ ảnh đã chỉnh sửa hoàn thiện đã sẵn sàng!</strong>{" "}
                Bấm vào ảnh để xem rõ hoặc bấm nút{" "}
                <strong>↓</strong> để tải ảnh chất lượng cao về máy.
              </span>
            </div>
          ) : isLocked ? (
            <div className="mt-4 inline-flex items-center gap-2.5 rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-4 py-2.5 text-sm text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>
                {isExpired && album.is_locked !== 1 ? (
                  <>
                    <strong>Album đã hết hạn chọn ảnh.</strong> Liên hệ nhiếp ảnh
                    gia nếu bạn muốn gia hạn để chọn thêm.
                  </>
                ) : (
                  <>
                    <strong>
                      Danh sách {heartedPhotos.length} ảnh đã được chốt!
                    </strong>{" "}
                    {hasEditedPhotos
                      ? "Nhiếp ảnh gia đã trả ảnh hoàn thiện — chuyển sang mục Ảnh đã chỉnh để tải về."
                      : "Liên hệ nhiếp ảnh gia nếu bạn muốn mở khoá để chọn lại."}
                  </>
                )}
              </span>
            </div>
          ) : (
            <p className="mt-3 max-w-2xl text-xs sm:text-sm text-white/60">
              Bấm vào biểu tượng trái tim ♥ trên những tấm ảnh bạn ưng ý nhất, sau
              đó bấm <strong>Chốt danh sách</strong> để gửi cho nhiếp ảnh gia.
            </p>
          )}
        </div>
      </section>

      {/* Sticky Proofing Control Bar (solid dark bg instead of heavy GPU backdrop-blur on mobile) */}
      <div
        ref={galleryTopRef}
        className="sticky top-0 z-30 border-b border-white/10 bg-[#0b0b0d]/95"
      >
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2.5 px-3 py-2.5 sm:px-6 lg:px-8">
          {/* Left: Category Switcher (if edited photos exist) + Original Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {hasEditedPhotos && (
              <div className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-[#141418] p-1">
                <button
                  type="button"
                  onClick={() => handleTabChange("edited")}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                    isEditedTab
                      ? "bg-emerald-600 text-white shadow-sm"
                      : "text-emerald-300/80 hover:text-white"
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Ảnh đã chỉnh ({editedPhotos.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleTabChange("original")}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    !isEditedTab
                      ? "bg-[#2a2a33] text-white"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  Ảnh gốc ({originalPhotos.length})
                </button>
              </div>
            )}

            {!isEditedTab && (
              <div className="inline-flex items-center gap-1 rounded-full bg-[#18181d] p-1">
                <button
                  type="button"
                  onClick={() => handleFilterChange("all")}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    filter === "all"
                      ? "bg-[#2a2a33] text-white"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  Tất cả ({originalPhotos.length})
                </button>
                <button
                  type="button"
                  onClick={() => handleFilterChange("hearted")}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    filter === "hearted"
                      ? "bg-[#e53935] text-white"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  <Heart
                    className={`h-3.5 w-3.5 ${
                      filter === "hearted"
                        ? "fill-white"
                        : heartedPhotos.length > 0
                          ? "fill-red-500 text-red-500"
                          : ""
                    }`}
                  />
                  <span>Đã thả tim ({heartedPhotos.length})</span>
                </button>
              </div>
            )}
          </div>

          {/* Right: Progress + Confirm Button (only on original tab) */}
          {!isEditedTab ? (
            <div className="flex items-center gap-3 ml-auto">
              {album.max_selections && (
                <div className="flex flex-col items-end">
                  <div className="flex items-center gap-1.5 text-xs font-semibold">
                    <Heart className="h-3.5 w-3.5 fill-[#e53935] text-[#e53935]" />
                    <span>
                      <span
                        className={
                          reachedLimit ? "text-emerald-400" : "text-white"
                        }
                      >
                        {heartedPhotos.length}
                      </span>
                      <span className="text-zinc-400">
                        {" "}
                        / {album.max_selections}
                      </span>
                    </span>
                  </div>

                  <div className="mt-1 h-1.5 w-24 sm:w-32 overflow-hidden rounded-full bg-white/10">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        reachedLimit ? "bg-emerald-500" : "bg-[#e53935]"
                      }`}
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                </div>
              )}

              {isLocked ? (
                <span className="inline-flex h-9 items-center gap-1.5 rounded-full bg-emerald-500/20 border border-emerald-500/35 px-3.5 text-xs font-semibold text-emerald-300">
                  <Lock className="h-3.5 w-3.5" />
                  <span>Đã chốt</span>
                </span>
              ) : (
                <button
                  type="button"
                  disabled={heartedPhotos.length === 0}
                  onClick={() => setConfirmOpen(true)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#e53935] px-4 text-xs font-bold text-white shadow-lg shadow-red-600/25 transition-all hover:bg-[#ef4444] disabled:opacity-40 disabled:shadow-none cursor-pointer"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Chốt danh sách</span>
                </button>
              )}
            </div>
          ) : (
            <div className="ml-auto flex items-center gap-2 text-xs text-emerald-300">
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">
                Bấm nút tải ↓ trên từng ảnh để lưu ảnh chất lượng cao
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Main Gallery Grid (36 photos/page, iOS-safe Flexbox Masonry) */}
      <main className="mx-auto max-w-[1440px] px-2.5 py-4 sm:px-6 sm:py-6 lg:px-8 space-y-4">
        <PaginationBar
          currentPage={safePage}
          totalPages={totalPages}
          totalItems={visiblePhotos.length}
          pageSize={PAGE_SIZE}
          onPageChange={handlePageChange}
          compact
        />

        {visiblePhotos.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-[#141418] py-20 text-center">
            <Heart className="h-10 w-10 text-zinc-600 mb-3" />
            <p className="text-sm font-medium text-zinc-300">
              Bạn chưa thả tim ảnh nào.
            </p>
            <button
              type="button"
              onClick={() => handleFilterChange("all")}
              className="mt-4 rounded-full bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20 cursor-pointer"
            >
              Xem tất cả {originalPhotos.length} ảnh
            </button>
          </div>
        ) : (
          <MasonryGrid
            items={pagedPhotos}
            getKey={(p) => p.id}
            renderItem={(photo, pageIdx) => {
              const isHearted = !isEditedTab && photo.is_hearted === 1;
              const globalIndex = (safePage - 1) * PAGE_SIZE + pageIdx;
              const showDownload = isEditedTab || album.allow_download !== 0;
              return (
                <div
                  className={`group relative overflow-hidden rounded-xl border bg-[#141418] transition-colors ${
                    isHearted
                      ? "border-[#e53935] ring-2 ring-[#e53935]/85"
                      : isEditedTab
                        ? "border-emerald-500/25 hover:border-emerald-400/50"
                        : "border-white/10 hover:border-white/25"
                  }`}
                >
                  <div
                    className="relative w-full cursor-pointer overflow-hidden bg-[#1b1b21]"
                    onClick={() => setLightboxIndex(globalIndex)}
                  >
                    <img
                      src={getClientPhotoUrl(photo, 480)}
                      alt={photo.filename}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={(e) => handleDriveImageError(e, photo, 480)}
                      className="block w-full h-auto object-cover"
                    />

                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />

                    {/* Big Tappable Heart Button (only on original proofing tab, no GPU backdrop-blur to prevent iOS OOM!) */}
                    {!isEditedTab && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleHeart(photo);
                        }}
                        disabled={isLocked}
                        className={`absolute right-2 top-2 flex h-10 w-10 items-center justify-center rounded-full transition-transform ${
                          isHearted
                            ? "bg-[#e53935] text-white shadow-md"
                            : "bg-black/65 text-white/95 hover:bg-black/85"
                        } ${isLocked ? "cursor-default" : "cursor-pointer"} ${
                          poppingId === photo.id ? "animate-heart-pop" : ""
                        }`}
                        aria-label={isHearted ? "Bỏ tim ảnh" : "Thả tim chọn ảnh"}
                      >
                        <Heart
                          className={`h-5 w-5 ${
                            isHearted ? "fill-white text-white" : ""
                          }`}
                        />
                      </button>
                    )}

                    {/* Filename Overlay + Download Button */}
                    <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 px-2.5 py-2">
                      <span className="truncate text-[11px] font-medium text-white/90 drop-shadow">
                        {photo.filename}
                      </span>
                      <div className="flex shrink-0 items-center gap-1.5">
                        {isHearted && (
                          <span className="rounded-full bg-[#e53935] px-2 py-0.5 text-[10px] font-bold text-white">
                            Đã chọn
                          </span>
                        )}
                        {showDownload && (
                          <a
                            href={getClientPhotoDownloadUrl(photo)}
                            download={photo.filename}
                            target={photo.direct_url ? "_blank" : undefined}
                            rel={photo.direct_url ? "noreferrer" : undefined}
                            onClick={(e) => e.stopPropagation()}
                            className={`flex h-8 w-8 items-center justify-center rounded-full shadow-md transition-transform hover:scale-105 ${
                              isEditedTab
                                ? "bg-emerald-500 text-white hover:bg-emerald-400"
                                : "bg-white/90 text-zinc-900 hover:bg-white"
                            }`}
                            title={
                              isEditedTab
                                ? `Tải ảnh đã chỉnh ${photo.filename}`
                                : `Tải ảnh gốc ${photo.filename}`
                            }
                            aria-label={`Tải ảnh ${photo.filename}`}
                          >
                            <Download className="h-4 w-4" />
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            }}
          />
        )}

        <PaginationBar
          currentPage={safePage}
          totalPages={totalPages}
          totalItems={visiblePhotos.length}
          pageSize={PAGE_SIZE}
          onPageChange={handlePageChange}
        />
      </main>

      {/* Fullscreen Lightbox (navigates across all visiblePhotos seamlessly) */}
      {lightboxIndex !== null && (
        <PhotoLightbox
          photos={visiblePhotos}
          currentIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onNavigate={handleLightboxNavigate}
          onToggleHeart={handleToggleHeart}
          isLocked={isLocked}
          hideHeart={isEditedTab}
          allowDownload={isEditedTab || album.allow_download !== 0}
          heartedCount={isEditedTab ? undefined : heartedPhotos.length}
          maxSelections={album.max_selections}
        />
      )}

      {/* Confirm & Lock Modal (lightweight thumbnails capped at 40 previews for iOS stability) */}
      {confirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && !locking) setConfirmOpen(false);
          }}
        >
          <div className="w-full max-w-xl rounded-2xl border border-white/15 bg-[#141418] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <div>
                <h2 className="text-lg font-bold text-white">
                  Xác nhận chốt danh sách ảnh
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Bạn đã chọn{" "}
                  <strong className="text-white">{heartedPhotos.length}</strong>
                  {album.max_selections ? ` / ${album.max_selections}` : ""} ảnh
                </p>
              </div>
              <button
                type="button"
                disabled={locking}
                onClick={() => setConfirmOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/10 text-zinc-400 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5">
              <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 max-h-60 overflow-y-auto pr-1">
                {heartedPhotos.slice(0, 40).map((p) => (
                  <div
                    key={p.id}
                    className="relative aspect-square overflow-hidden rounded-lg border border-white/10 bg-black/40"
                  >
                    <img
                      src={getClientPhotoUrl(p, 200)}
                      alt={p.filename}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={(e) => handleDriveImageError(e, p, 200)}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute inset-x-0 bottom-0 truncate bg-black/70 px-1 py-0.5 text-[9px] text-white/90">
                      {p.filename}
                    </span>
                  </div>
                ))}
              </div>

              {heartedPhotos.length > 40 && (
                <p className="mt-2 text-center text-xs text-zinc-400">
                  ... và {heartedPhotos.length - 40} ảnh đã chọn khác
                </p>
              )}

              <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-200 leading-relaxed">
                Sau khi bấm <strong>Xác nhận chốt</strong>, danh sách sẽ được
                khoá lại để gửi cho nhiếp ảnh gia tiến hành chỉnh sửa. Nếu sau
                này cần đổi ảnh, bạn vẫn có thể nhắn nhiếp ảnh gia mở khoá lại.
              </div>

              <div className="mt-5 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  disabled={locking}
                  onClick={() => setConfirmOpen(false)}
                  className="rounded-full border border-white/15 px-4 py-2 text-xs font-semibold text-zinc-300 hover:bg-white/5 cursor-pointer"
                >
                  Xem lại thêm
                </button>
                <button
                  type="button"
                  disabled={locking}
                  onClick={handleConfirmLock}
                  className="inline-flex items-center gap-2 rounded-full bg-[#e53935] px-5 py-2 text-xs font-bold text-white shadow-lg shadow-red-600/25 hover:bg-[#ef4444] disabled:opacity-60 cursor-pointer"
                >
                  {locking ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Đang chốt...</span>
                    </>
                  ) : (
                    <>
                      <Lock className="h-3.5 w-3.5" />
                      <span>Xác nhận chốt &amp; khoá ({heartedPhotos.length} ảnh)</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}
