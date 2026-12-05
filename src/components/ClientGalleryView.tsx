"use client";

import { useMemo, useState } from "react";
import {
  Heart,
  Lock,
  CheckCircle2,
  Camera,
  Sparkles,
  X,
  Loader2,
  Images,
} from "lucide-react";
import type { Photo } from "@/lib/types";
import {
  getClientPhotoUrl,
  handleDriveImageError,
} from "@/lib/client-utils";
import { PhotoLightbox } from "./PhotoLightbox";
import { ToastContainer, type ToastItem } from "./Toast";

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
  photo_count: number;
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
  const [filter, setFilter] = useState<"all" | "hearted">("all");
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [locking, setLocking] = useState(false);
  const [poppingId, setPoppingId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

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
    () => photos.filter((p) => p.is_hearted === 1),
    [photos]
  );

  const visiblePhotos = useMemo(
    () => (filter === "hearted" ? heartedPhotos : photos),
    [filter, heartedPhotos, photos]
  );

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
        "Danh sách ảnh đã được chốt và khoá. Hãy liên hệ nhiếp ảnh gia nếu bạn cần thay đổi."
      );
      return;
    }

    const prevHearted = photo.is_hearted === 1;
    const nextHearted = !prevHearted;

    // Client-side pre-check for snappy UX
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

    // Optimistic update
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
        // Revert optimistic update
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

  const coverUrl = album.cover_photo
    ? getClientPhotoUrl(album.cover_photo, 1600)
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
              referrerPolicy="no-referrer"
              onError={(e) =>
                handleDriveImageError(e, album.cover_photo!, 1600)
              }
              className="h-full w-full object-cover opacity-30 blur-sm scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-[#0b0b0d]/75 to-[#0b0b0d]" />
          </div>
        )}

        <div className="relative mx-auto max-w-[1440px] px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-white/70">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#e53935] text-white">
              <Camera className="h-3.5 w-3.5" />
            </span>
            <span>{studioName}</span>
          </div>

          <h1 className="mt-4 text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
            {album.title}
          </h1>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-white/75">
            {album.client_name && (
              <span>
                Dành cho <strong className="text-white">{album.client_name}</strong>
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <Images className="h-4 w-4 text-white/60" />
              {photos.length} ảnh
            </span>
            {album.max_selections && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-0.5 text-xs font-medium text-white">
                <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                Gói chụp chọn tối đa {album.max_selections} ảnh
              </span>
            )}
          </div>

          {isLocked ? (
            <div className="mt-5 inline-flex items-center gap-2.5 rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-4 py-2.5 text-sm text-emerald-300">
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
                    Liên hệ nhiếp ảnh gia nếu bạn muốn mở khoá để chọn lại.
                  </>
                )}
              </span>
            </div>
          ) : (
            <p className="mt-4 max-w-2xl text-xs sm:text-sm text-white/60">
              Bấm vào biểu tượng trái tim ♥ trên những tấm ảnh bạn ưng ý nhất, sau
              đó bấm <strong>Chốt danh sách</strong> để gửi cho nhiếp ảnh gia.
            </p>
          )}
        </div>
      </section>

      {/* Sticky Proofing Control Bar */}
      <div className="sticky top-0 z-30 border-b border-white/10 bg-[#0b0b0d]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          {/* Left: Filter Pills */}
          <div className="inline-flex items-center gap-1 rounded-full bg-[#18181d] p-1">
            <button
              type="button"
              onClick={() => setFilter("all")}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                filter === "all"
                  ? "bg-[#2a2a33] text-white"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              Tất cả ({photos.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter("hearted")}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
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

          {/* Right: Progress + Confirm Button */}
          <div className="flex items-center gap-3 sm:gap-4 ml-auto">
            <div className="flex flex-col items-end">
              <div className="flex items-center gap-1.5 text-xs font-semibold">
                <Heart className="h-3.5 w-3.5 fill-[#e53935] text-[#e53935]" />
                <span>
                  {album.max_selections ? (
                    <>
                      <span
                        className={
                          reachedLimit ? "text-emerald-400" : "text-white"
                        }
                      >
                        {heartedPhotos.length}
                      </span>
                      <span className="text-zinc-400">
                        {" "}
                        / {album.max_selections} ảnh
                      </span>
                    </>
                  ) : (
                    <span>{heartedPhotos.length} ảnh đã chọn</span>
                  )}
                </span>
              </div>

              {album.max_selections && (
                <div className="mt-1 h-1.5 w-28 sm:w-36 overflow-hidden rounded-full bg-white/10">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      reachedLimit ? "bg-emerald-500" : "bg-[#e53935]"
                    }`}
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              )}
            </div>

            {isLocked ? (
              <span className="inline-flex h-9 items-center gap-1.5 rounded-full bg-emerald-500/20 border border-emerald-500/35 px-4 text-xs font-semibold text-emerald-300">
                <Lock className="h-3.5 w-3.5" />
                <span>Đã chốt</span>
              </span>
            ) : (
              <button
                type="button"
                disabled={heartedPhotos.length === 0}
                onClick={() => setConfirmOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#e53935] px-4 sm:px-5 text-xs font-bold text-white shadow-lg shadow-red-600/25 transition-all hover:bg-[#ef4444] disabled:opacity-40 disabled:shadow-none cursor-pointer"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Chốt danh sách</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Gallery Grid */}
      <main className="mx-auto max-w-[1440px] px-3 py-6 sm:px-6 lg:px-8">
        {visiblePhotos.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-[#141418] py-20 text-center">
            <Heart className="h-10 w-10 text-zinc-600 mb-3" />
            <p className="text-sm font-medium text-zinc-300">
              Bạn chưa thả tim ảnh nào.
            </p>
            <button
              type="button"
              onClick={() => setFilter("all")}
              className="mt-4 rounded-full bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20 cursor-pointer"
            >
              Xem tất cả {photos.length} ảnh
            </button>
          </div>
        ) : (
          <div className="columns-2 gap-3 sm:columns-3 lg:columns-4 space-y-3">
            {visiblePhotos.map((photo, index) => {
              const isHearted = photo.is_hearted === 1;
              return (
                <div
                  key={photo.id}
                  className={`group relative break-inside-avoid overflow-hidden rounded-xl border bg-[#141418] transition-all duration-200 ${
                    isHearted
                      ? "border-[#e53935] ring-2 ring-[#e53935]/80 shadow-lg shadow-red-900/20"
                      : "border-white/10 hover:border-white/25"
                  }`}
                >
                  <div
                    className="relative w-full cursor-pointer overflow-hidden bg-[#1b1b21]"
                    onClick={() => setLightboxIndex(index)}
                  >
                    <img
                      src={getClientPhotoUrl(photo, 720)}
                      alt={photo.filename}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={(e) => handleDriveImageError(e, photo, 720)}
                      className="block w-full h-auto object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                    />

                    {/* Subtle dark gradient at bottom for filename legibility */}
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />

                    {/* Big Tappable Heart Button */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleHeart(photo);
                      }}
                      disabled={isLocked}
                      className={`absolute right-2.5 top-2.5 flex h-10 w-10 items-center justify-center rounded-full backdrop-blur-md transition-all ${
                        isHearted
                          ? "bg-[#e53935] text-white shadow-lg shadow-red-600/40 scale-100"
                          : "bg-black/55 text-white/90 hover:bg-black/80 hover:scale-105"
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

                    {/* Filename Overlay */}
                    <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 px-3 py-2">
                      <span className="truncate text-[11px] font-medium text-white/90 drop-shadow">
                        {photo.filename}
                      </span>
                      {isHearted && (
                        <span className="shrink-0 rounded-full bg-[#e53935] px-2 py-0.5 text-[10px] font-bold text-white">
                          Đã chọn
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Fullscreen Lightbox */}
      {lightboxIndex !== null && (
        <PhotoLightbox
          photos={visiblePhotos}
          currentIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onNavigate={setLightboxIndex}
          onToggleHeart={handleToggleHeart}
          isLocked={isLocked}
          heartedCount={heartedPhotos.length}
          maxSelections={album.max_selections}
        />
      )}

      {/* Confirm & Lock Modal */}
      {confirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget && !locking) setConfirmOpen(false);
          }}
        >
          <div className="w-full max-w-xl rounded-2xl border border-white/15 bg-[#141418] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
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

            <div className="p-6">
              {/* Thumbnail preview of selected photos */}
              <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 max-h-60 overflow-y-auto pr-1">
                {heartedPhotos.map((p) => (
                  <div
                    key={p.id}
                    className="relative aspect-square overflow-hidden rounded-lg border border-white/10 bg-black/40"
                  >
                    <img
                      src={getClientPhotoUrl(p, 300)}
                      alt={p.filename}
                      referrerPolicy="no-referrer"
                      onError={(e) => handleDriveImageError(e, p, 300)}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute inset-x-0 bottom-0 truncate bg-black/70 px-1 py-0.5 text-[9px] text-white/90">
                      {p.filename}
                    </span>
                  </div>
                ))}
              </div>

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
