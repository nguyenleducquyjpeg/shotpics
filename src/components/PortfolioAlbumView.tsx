"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Camera,
  ChevronLeft,
  ChevronRight,
  Images,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { Photo } from "@/lib/types";
import {
  getClientPhotoUrl,
  handleDriveImageError,
} from "@/lib/client-utils";

export function PortfolioAlbumView({
  studioName,
  albumTitle,
  photos,
}: {
  studioName: string;
  albumTitle: string;
  photos: Photo[];
}) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const currentPhoto = lightboxIndex !== null ? photos[lightboxIndex] : null;
  const hasPrev = lightboxIndex !== null && lightboxIndex > 0;
  const hasNext = lightboxIndex !== null && lightboxIndex < photos.length - 1;

  useEffect(() => {
    setZoomed(false);
    setImgLoaded(false);
  }, [lightboxIndex]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [lightboxIndex]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setLightboxIndex(null);
      else if (e.key === "ArrowLeft" && hasPrev)
        setLightboxIndex((i) => (i !== null ? i - 1 : null));
      else if (e.key === "ArrowRight" && hasNext)
        setLightboxIndex((i) => (i !== null ? i + 1 : null));
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxIndex, hasPrev, hasNext]);

  return (
    <div className="min-h-screen bg-[#09090b] text-[#f5f5f7]">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#09090b]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-zinc-300 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Quay lại Portfolio</span>
          </Link>

          <Link
            href="/"
            className="flex items-center gap-2 text-sm font-bold tracking-tight text-white"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#e53935] text-white">
              <Camera className="h-3.5 w-3.5" />
            </span>
            <span>{studioName}</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] px-3 py-8 sm:px-6 sm:py-12 lg:px-8">
        <div className="mb-8 text-center">
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white">
            {albumTitle}
          </h1>
          <p className="mt-2 inline-flex items-center gap-1.5 text-xs sm:text-sm text-zinc-400">
            <Images className="h-4 w-4" />
            <span>{photos.length} ảnh</span>
          </p>
        </div>

        <div className="columns-2 gap-3 sm:columns-3 lg:columns-4 space-y-3">
          {photos.map((photo, index) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => setLightboxIndex(index)}
              className="group relative block w-full break-inside-avoid overflow-hidden rounded-xl border border-white/10 bg-[#141418] focus:outline-none hover:border-white/25 cursor-pointer"
            >
              <img
                src={getClientPhotoUrl(photo, 800)}
                alt={photo.filename}
                loading="lazy"
                referrerPolicy="no-referrer"
                onError={(e) => handleDriveImageError(e, photo, 800)}
                className="block w-full h-auto object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
            </button>
          ))}
        </div>
      </main>

      {/* Read-only Lightbox */}
      {currentPhoto && lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-black/95 text-white backdrop-blur-md select-none"
          onTouchStart={(e) => {
            touchStartX.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            if (touchStartX.current === null || zoomed) return;
            const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
            const delta = endX - touchStartX.current;
            if (delta > 60 && hasPrev) setLightboxIndex(lightboxIndex - 1);
            if (delta < -60 && hasNext) setLightboxIndex(lightboxIndex + 1);
            touchStartX.current = null;
          }}
        >
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 sm:px-6">
            <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold tabular-nums">
              {lightboxIndex + 1} / {photos.length}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setZoomed((z) => !z)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 cursor-pointer"
              >
                {zoomed ? (
                  <ZoomOut className="h-4 w-4" />
                ) : (
                  <ZoomIn className="h-4 w-4" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div
            className="relative flex-1 flex items-center justify-center overflow-auto p-3 sm:p-8"
            onClick={(e) => {
              if (e.target === e.currentTarget) setLightboxIndex(null);
            }}
          >
            {hasPrev && (
              <button
                type="button"
                onClick={() => setLightboxIndex(lightboxIndex - 1)}
                className="fixed left-3 sm:left-6 top-1/2 -translate-y-1/2 z-20 flex h-11 w-11 items-center justify-center rounded-full bg-black/60 border border-white/15 hover:bg-black/85 cursor-pointer"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
            )}

            <div className="relative flex items-center justify-center">
              {!imgLoaded && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-white" />
                </div>
              )}
              <img
                key={currentPhoto.id}
                src={getClientPhotoUrl(currentPhoto, zoomed ? 2400 : 1800)}
                alt={currentPhoto.filename}
                referrerPolicy="no-referrer"
                onError={(e) =>
                  handleDriveImageError(e, currentPhoto, zoomed ? 2400 : 1800)
                }
                onLoad={() => setImgLoaded(true)}
                onClick={() => setZoomed((z) => !z)}
                className={`rounded-lg transition-opacity duration-200 ${
                  zoomed
                    ? "max-w-none w-auto max-h-none h-[145vh] cursor-zoom-out"
                    : "max-h-[calc(100vh-110px)] max-w-[calc(100vw-32px)] sm:max-w-[calc(100vw-140px)] object-contain cursor-zoom-in"
                } ${imgLoaded ? "opacity-100" : "opacity-0"}`}
              />
            </div>

            {hasNext && (
              <button
                type="button"
                onClick={() => setLightboxIndex(lightboxIndex + 1)}
                className="fixed right-3 sm:right-6 top-1/2 -translate-y-1/2 z-20 flex h-11 w-11 items-center justify-center rounded-full bg-black/60 border border-white/15 hover:bg-black/85 cursor-pointer"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
