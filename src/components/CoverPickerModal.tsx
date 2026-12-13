"use client";

import { useEffect, useState } from "react";
import { X, Check, Loader2, Image as ImageIcon } from "lucide-react";
import type { AlbumWithStats, Photo } from "@/lib/types";
import {
  getClientPhotoUrl,
  handleDriveImageError,
} from "@/lib/client-utils";
import { PaginationBar } from "./PaginationBar";

const COVER_PAGE_SIZE = 32;

interface CoverPickerModalProps {
  album: AlbumWithStats | null;
  photos?: Photo[];
  onClose: () => void;
  onUpdated: (updatedAlbum: AlbumWithStats) => void;
}

export function CoverPickerModal({
  album,
  photos: initialPhotos,
  onClose,
  onUpdated,
}: CoverPickerModalProps) {
  const [photos, setPhotos] = useState<Photo[]>(initialPhotos || []);
  const [page, setPage] = useState(1);
  const [loadingPhotos, setLoadingPhotos] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!album) return;
    setPage(1);
    if (initialPhotos && initialPhotos.length > 0) {
      setPhotos(initialPhotos);
      return;
    }
    setLoadingPhotos(true);
    setError("");
    fetch(`/api/albums/${album.id}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.photos) setPhotos(data.photos);
        else setError("Không tải được danh sách ảnh của album.");
      })
      .catch(() => setError("Lỗi kết nối máy chủ."))
      .finally(() => setLoadingPhotos(false));
  }, [album, initialPhotos]);

  if (!album) return null;

  async function selectCover(photo: Photo) {
    if (!album) return;
    setSavingId(photo.id);
    setError("");
    try {
      const res = await fetch(`/api/albums/${album.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cover_photo_id: photo.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Không thể đổi ảnh bìa.");
      onUpdated(data.album);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Đổi ảnh bìa thất bại.");
    } finally {
      setSavingId(null);
    }
  }

  const currentCoverId = album.cover_photo_id || album.cover_photo?.id || null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget && !savingId) onClose();
      }}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-3xl flex-col rounded-2xl border shadow-2xl overflow-hidden"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-strong)",
        }}
      >
        <div
          className="flex items-center justify-between border-b px-6 py-4"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#e53935]/15 text-[#ef4444]">
              <ImageIcon className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-base font-bold">
                Chọn ảnh bìa — {album.title}
              </h2>
              <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                Bấm vào bất kỳ tấm ảnh nào bên dưới để đặt làm ảnh bìa album
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={Boolean(savingId)}
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/10 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {error && (
            <div className="mb-4 rounded-xl border border-red-500/35 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-400">
              {error}
            </div>
          )}

          {loadingPhotos ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3 text-sm opacity-70">
              <Loader2 className="h-6 w-6 animate-spin text-[#ef4444]" />
              <span>Đang tải ảnh trong album...</span>
            </div>
          ) : photos.length === 0 ? (
            <div className="py-16 text-center text-sm opacity-60">
              Album này chưa có ảnh nào.
            </div>
          ) : (
            <div className="space-y-4">
              <PaginationBar
                currentPage={page}
                totalPages={Math.max(1, Math.ceil(photos.length / COVER_PAGE_SIZE))}
                totalItems={photos.length}
                pageSize={COVER_PAGE_SIZE}
                onPageChange={setPage}
                compact
              />
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {photos
                  .slice((page - 1) * COVER_PAGE_SIZE, page * COVER_PAGE_SIZE)
                  .map((photo) => {
                const isSelected = currentCoverId === photo.id;
                const isSaving = savingId === photo.id;
                return (
                  <button
                    key={photo.id}
                    type="button"
                    disabled={Boolean(savingId)}
                    onClick={() => selectCover(photo)}
                    className={`group relative overflow-hidden rounded-xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? "border-emerald-500 ring-2 ring-emerald-500"
                        : "border-white/10 hover:border-red-500/70"
                    }`}
                    style={{ backgroundColor: "var(--bg-surface-2)" }}
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden">
                      <img
                        src={getClientPhotoUrl(photo, 360)}
                        alt={photo.filename}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        onError={(e) => handleDriveImageError(e, photo, 360)}
                        className="h-full w-full object-cover object-[50%_20%] transition-transform duration-300 group-hover:scale-105"
                      />
                      {isSelected && (
                        <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-bold text-white shadow">
                          <Check className="h-3 w-3" />
                          Ảnh bìa
                        </span>
                      )}
                      {isSaving && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/60">
                          <Loader2 className="h-5 w-5 animate-spin text-white" />
                        </div>
                      )}
                    </div>
                    <div
                      className="truncate px-2.5 py-1.5 text-[11px]"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      {photo.filename}
                    </div>
                  </button>
                );
              })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
