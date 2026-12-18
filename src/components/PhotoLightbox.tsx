"use client";

import { useEffect, useRef, useState } from "react";
import {
  X,
  ChevronLeft,
  ChevronRight,
  Heart,
  ZoomIn,
  ZoomOut,
  Image as ImageIcon,
  Lock,
  Download,
} from "lucide-react";
import type { Photo } from "@/lib/types";
import {
  getClientPhotoDownloadUrl,
  getClientPhotoUrl,
  handleDriveImageError,
} from "@/lib/client-utils";

interface PhotoLightboxProps {
  photos: Photo[];
  currentIndex: number;
  onClose: () => void;
  onNavigate: (nextIndex: number) => void;
  onToggleHeart: (photo: Photo) => void;
  isLocked?: boolean;
  hideHeart?: boolean;
  allowDownload?: boolean;
  canSetCover?: boolean;
  coverPhotoId?: string | null;
  onSetCover?: (photo: Photo) => void;
  heartedCount?: number;
  maxSelections?: number | null;
}

export function PhotoLightbox({
  photos,
  currentIndex,
  onClose,
  onNavigate,
  onToggleHeart,
  isLocked = false,
  hideHeart = false,
  allowDownload = false,
  canSetCover = false,
  coverPhotoId,
  onSetCover,
  heartedCount,
  maxSelections,
}: PhotoLightboxProps) {
  const [zoomed, setZoomed] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const photo = photos[currentIndex];
  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex < photos.length - 1;

  useEffect(() => {
    setZoomed(false);
    setImgLoaded(false);
  }, [currentIndex]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowLeft" && hasPrev) {
        onNavigate(currentIndex - 1);
      } else if (e.key === "ArrowRight" && hasNext) {
        onNavigate(currentIndex + 1);
      } else if (
        (e.key === " " || e.key.toLowerCase() === "h") &&
        photo &&
        !isLocked &&
        !hideHeart
      ) {
        e.preventDefault();
        onToggleHeart(photo);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentIndex, hasPrev, hasNext, photo, isLocked, hideHeart, onClose, onNavigate, onToggleHeart]);

  // Preload only the next photo at mobile-safe resolution to avoid iOS OOM crashes
  useEffect(() => {
    const nextPhoto = photos[currentIndex + 1];
    if (nextPhoto) {
      const img = new window.Image();
      img.referrerPolicy = "no-referrer";
      img.decoding = "async";
      img.src = getClientPhotoUrl(nextPhoto, 1280);
    }
  }, [currentIndex, photos]);

  if (!photo) return null;

  const isHearted = photo.is_hearted === 1;
  const isCover = coverPhotoId === photo.id;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-black/96 text-white select-none"
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null || zoomed) return;
        const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
        const delta = endX - touchStartX.current;
        if (delta > 60 && hasPrev) onNavigate(currentIndex - 1);
        if (delta < -60 && hasNext) onNavigate(currentIndex + 1);
        touchStartX.current = null;
      }}
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3 min-w-0">
          <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-white/90">
            {currentIndex + 1} / {photos.length}
          </span>
          <span className="truncate text-sm font-medium text-white/90">
            {photo.filename}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {!hideHeart && typeof heartedCount === "number" && (
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white/85">
              <Heart className="h-3.5 w-3.5 fill-red-500 text-red-500" />
              {maxSelections
                ? `${heartedCount} / ${maxSelections}`
                : `${heartedCount} đã chọn`}
            </span>
          )}

          {canSetCover && onSetCover && (
            <button
              type="button"
              onClick={() => onSetCover(photo)}
              className={`hidden sm:inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                isCover
                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                  : "bg-white/10 text-white/85 hover:bg-white/20"
              }`}
            >
              <ImageIcon className="h-3.5 w-3.5" />
              {isCover ? "Ảnh bìa hiện tại" : "Đặt làm ảnh bìa"}
            </button>
          )}

          {allowDownload && (
            <a
              href={getClientPhotoDownloadUrl(photo)}
              download={photo.filename}
              target={photo.direct_url ? "_blank" : undefined}
              rel={photo.direct_url ? "noreferrer" : undefined}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/15 px-3 sm:px-3.5 text-xs font-semibold text-white hover:bg-white/25 transition-colors"
              title={`Tải ảnh gốc ${photo.filename}`}
            >
              <Download className="h-4 w-4" />
              <span className="hidden sm:inline">Tải ảnh</span>
            </a>
          )}

          <button
            type="button"
            onClick={() => setZoomed((z) => !z)}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white/85 hover:bg-white/20 transition-colors cursor-pointer"
            title={zoomed ? "Thu nhỏ" : "Phóng to"}
          >
            {zoomed ? (
              <ZoomOut className="h-4 w-4" />
            ) : (
              <ZoomIn className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white/85 hover:bg-white/20 transition-colors cursor-pointer"
            title="Đóng (Esc)"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Main Canvas */}
      <div
        className="relative flex-1 flex items-center justify-center overflow-auto p-3 sm:p-8"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        {hasPrev && (
          <button
            type="button"
            onClick={() => onNavigate(currentIndex - 1)}
            className="fixed left-3 sm:left-6 top-1/2 -translate-y-1/2 z-20 flex h-11 w-11 items-center justify-center rounded-full bg-black/60 border border-white/15 text-white hover:bg-black/85 transition-colors cursor-pointer"
            aria-label="Ảnh trước"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
        )}

        <div className="relative flex items-center justify-center max-w-full max-h-full">
          {!imgLoaded && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="h-9 w-9 animate-spin rounded-full border-2 border-white/20 border-t-white" />
            </div>
          )}
          <img
            key={photo.id}
            src={getClientPhotoUrl(photo, zoomed ? 2048 : 1280)}
            alt={photo.filename}
            decoding="async"
            referrerPolicy="no-referrer"
            onError={(e) =>
              handleDriveImageError(e, photo, zoomed ? 2048 : 1280)
            }
            onLoad={() => setImgLoaded(true)}
            onClick={() => setZoomed((z) => !z)}
            className={`rounded-lg transition-all duration-200 ${
              zoomed
                ? "max-w-none w-auto max-h-none h-[145vh] cursor-zoom-out"
                : "max-h-[calc(100vh-165px)] max-w-[calc(100vw-32px)] sm:max-w-[calc(100vw-140px)] object-contain cursor-zoom-in"
            } ${imgLoaded ? "opacity-100" : "opacity-0"}`}
          />
        </div>

        {hasNext && (
          <button
            type="button"
            onClick={() => onNavigate(currentIndex + 1)}
            className="fixed right-3 sm:right-6 top-1/2 -translate-y-1/2 z-20 flex h-11 w-11 items-center justify-center rounded-full bg-black/60 border border-white/15 text-white hover:bg-black/85 transition-colors cursor-pointer"
            aria-label="Ảnh tiếp theo"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        )}
      </div>

      {/* Bottom Action Bar */}
      <div className="flex items-center justify-between gap-4 border-t border-white/10 bg-black/75 px-4 py-3.5 sm:px-6">
        <div className="hidden sm:flex items-center gap-3 text-xs text-white/50">
          <span>← / → chuyển ảnh</span>
          {!isLocked && !hideHeart && <span>• Phím Space hoặc H để thả tim</span>}
          <span>• Esc để đóng</span>
        </div>

        <div className="flex flex-1 sm:flex-initial items-center justify-center sm:justify-end gap-3">
          {hideHeart ? (
            allowDownload ? (
              <a
                href={getClientPhotoDownloadUrl(photo)}
                download={photo.filename}
                target={photo.direct_url ? "_blank" : undefined}
                rel={photo.direct_url ? "noreferrer" : undefined}
                className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-emerald-600/30 hover:bg-emerald-500 transition-colors"
              >
                <Download className="h-4 w-4" />
                <span>Tải ảnh chất lượng cao</span>
              </a>
            ) : null
          ) : isLocked ? (
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-5 py-2.5 text-sm font-medium text-white/75">
              {isHearted ? (
                <>
                  <Heart className="h-4 w-4 fill-red-500 text-red-500" />
                  <span>Đã chọn (Album đã khoá)</span>
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4" />
                  <span>Album đã khoá lựa chọn</span>
                </>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onToggleHeart(photo)}
              className={`inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold transition-all cursor-pointer ${
                isHearted
                  ? "bg-[#e53935] text-white shadow-lg shadow-red-600/35 hover:bg-red-500"
                  : "bg-white/15 text-white hover:bg-white/25"
              }`}
            >
              <Heart
                className={`h-4 w-4 ${
                  isHearted ? "fill-white text-white animate-heart-pop" : ""
                }`}
              />
              <span>{isHearted ? "Đã thả tim" : "Thả tim chọn ảnh"}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
