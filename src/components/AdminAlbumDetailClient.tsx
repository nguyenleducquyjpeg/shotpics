"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  ArrowLeft,
  Copy,
  ExternalLink,
  RefreshCw,
  Lock,
  Unlock,
  Heart,
  Download,
  SlidersHorizontal,
  Trash2,
  Check,
  Image as ImageIcon,
  Search,
  HardDrive,
  X,
  Loader2,
  ClipboardCheck,
  Globe,
} from "lucide-react";
import type { AlbumWithStats, ExportFormat, Photo } from "@/lib/types";
import {
  formatSelectedFilenames,
  getClientPhotoUrl,
} from "@/lib/client-utils";
import { TopNav } from "./TopNav";
import { PhotoLightbox } from "./PhotoLightbox";
import { CoverPickerModal } from "./CoverPickerModal";
import { ToastContainer, type ToastItem } from "./Toast";

type PhotoFilter = "all" | "hearted" | "unhearted";

export function AdminAlbumDetailClient({
  initialAlbum,
  initialPhotos,
  studioName,
}: {
  initialAlbum: AlbumWithStats;
  initialPhotos: Photo[];
  studioName: string;
}) {
  const router = useRouter();
  const [album, setAlbum] = useState<AlbumWithStats>(initialAlbum);
  const [photos, setPhotos] = useState<Photo[]>(initialPhotos);
  const [filter, setFilter] = useState<PhotoFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [exportFormat, setExportFormat] =
    useState<ExportFormat>("lightroom_no_ext");
  const [showExportPreview, setShowExportPreview] = useState(false);
  const [copiedExport, setCopiedExport] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [togglingLock, setTogglingLock] = useState(false);
  const [togglingPortfolio, setTogglingPortfolio] = useState(false);
  const [coverPickerOpen, setCoverPickerOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editTitle, setEditTitle] = useState(initialAlbum.title);
  const [editClientName, setEditClientName] = useState(
    initialAlbum.client_name
  );
  const [editMaxSelections, setEditMaxSelections] = useState(
    initialAlbum.max_selections ? String(initialAlbum.max_selections) : ""
  );
  const [editExpiresAt, setEditExpiresAt] = useState(
    initialAlbum.expires_at ? initialAlbum.expires_at.slice(0, 10) : ""
  );
  const [savingEdit, setSavingEdit] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  function pushToast(type: ToastItem["type"], message: string) {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }

  const heartedPhotos = useMemo(
    () => photos.filter((p) => p.is_hearted === 1),
    [photos]
  );

  const visiblePhotos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return photos.filter((p) => {
      if (filter === "hearted" && p.is_hearted !== 1) return false;
      if (filter === "unhearted" && p.is_hearted === 1) return false;
      if (q && !p.filename.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [photos, filter, searchQuery]);

  const exportText = useMemo(
    () =>
      formatSelectedFilenames(
        heartedPhotos.map((p) => p.filename),
        exportFormat
      ),
    [heartedPhotos, exportFormat]
  );

  async function handleCopyClientLink() {
    const url = `${window.location.origin}/g/${album.slug}`;
    try {
      await navigator.clipboard.writeText(url);
      pushToast("success", "Đã copy link gửi khách hàng!");
    } catch {
      pushToast("error", "Không thể copy tự động.");
    }
  }

  async function handleCopyExport() {
    if (heartedPhotos.length === 0) {
      pushToast("info", "Khách chưa thả tim ảnh nào trong album này.");
      return;
    }
    try {
      await navigator.clipboard.writeText(exportText);
      setCopiedExport(true);
      pushToast(
        "success",
        `Đã copy ${heartedPhotos.length} tên file! Bạn có thể dán thẳng vào bộ lọc Lightroom / Capture One.`
      );
      setTimeout(() => setCopiedExport(false), 2500);
    } catch {
      setShowExportPreview(true);
      pushToast("info", "Đã mở khung xem trước để bạn copy thủ công.");
    }
  }

  function handleDownloadTxt() {
    if (heartedPhotos.length === 0) return;
    const blob = new Blob([exportText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${album.slug}-selected-${heartedPhotos.length}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    pushToast("success", "Đã tải file danh sách ảnh đã chọn (.txt).");
  }

  async function handleSyncDrive() {
    setSyncing(true);
    try {
      const res = await fetch(`/api/albums/${album.id}/sync`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        pushToast("error", data.error || "Đồng bộ Google Drive thất bại.");
      } else {
        setAlbum(data.album);
        setPhotos(data.photos);
        pushToast(
          "success",
          `Đồng bộ xong: ${data.sync.total} ảnh (+${data.sync.added} mới, -${data.sync.removed} đã xoá). Các tim cũ vẫn được giữ nguyên!`
        );
        if (data.sync.warning) {
          pushToast("info", data.sync.warning);
        }
      }
    } catch {
      pushToast("error", "Lỗi kết nối khi đồng bộ.");
    } finally {
      setSyncing(false);
    }
  }

  async function handleToggleLock() {
    setTogglingLock(true);
    const nextLocked = album.is_locked !== 1;
    try {
      const res = await fetch(`/api/albums/${album.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_locked: nextLocked }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setAlbum(data.album);
      pushToast(
        "success",
        nextLocked
          ? "Đã khoá album. Khách không thể thay đổi lựa chọn nữa."
          : "Đã mở khoá album! Khách có thể tiếp tục thả/bỏ tim ảnh."
      );
    } catch (err) {
      pushToast(
        "error",
        err instanceof Error ? err.message : "Thao tác thất bại."
      );
    } finally {
      setTogglingLock(false);
    }
  }

  async function handleTogglePortfolio() {
    setTogglingPortfolio(true);
    const nextPublic = album.is_public_portfolio !== 1;
    try {
      const res = await fetch(`/api/albums/${album.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_public_portfolio: nextPublic }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setAlbum(data.album);
      pushToast(
        "success",
        nextPublic
          ? "Đã đưa album lên trang chủ Portfolio công khai (chế độ chỉ xem)!"
          : "Đã ẩn album khỏi trang chủ Portfolio."
      );
    } catch (err) {
      pushToast(
        "error",
        err instanceof Error ? err.message : "Thao tác thất bại."
      );
    } finally {
      setTogglingPortfolio(false);
    }
  }

  async function handleToggleHeart(photo: Photo) {
    const prevHearted = photo.is_hearted === 1;
    const optimisticHearted = !prevHearted;

    setPhotos((prev) =>
      prev.map((p) =>
        p.id === photo.id ? { ...p, is_hearted: optimisticHearted ? 1 : 0 } : p
      )
    );

    try {
      const res = await fetch(`/api/albums/${album.id}/heart`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          photoId: photo.id,
          hearted: optimisticHearted,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPhotos((prev) =>
          prev.map((p) =>
            p.id === photo.id ? { ...p, is_hearted: prevHearted ? 1 : 0 } : p
          )
        );
        pushToast("error", data.error || "Không thể cập nhật trạng thái tim.");
        return;
      }
      setAlbum((prev) => ({ ...prev, hearted_count: data.hearted_count }));
    } catch {
      setPhotos((prev) =>
        prev.map((p) =>
          p.id === photo.id ? { ...p, is_hearted: prevHearted ? 1 : 0 } : p
        )
      );
      pushToast("error", "Lỗi kết nối máy chủ.");
    }
  }

  async function handleSetCover(photo: Photo) {
    try {
      const res = await fetch(`/api/albums/${album.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cover_photo_id: photo.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setAlbum(data.album);
      pushToast("success", `Đã đặt "${photo.filename}" làm ảnh bìa album!`);
    } catch {
      pushToast("error", "Không thể đặt ảnh bìa.");
    }
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    setSavingEdit(true);
    try {
      const res = await fetch(`/api/albums/${album.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editTitle,
          client_name: editClientName,
          max_selections: editMaxSelections.trim()
            ? Number(editMaxSelections)
            : null,
          expires_at: editExpiresAt || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setAlbum(data.album);
      setEditOpen(false);
      pushToast("success", "Đã cập nhật thông tin album.");
    } catch (err) {
      pushToast(
        "error",
        err instanceof Error ? err.message : "Không thể cập nhật."
      );
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDeleteAlbum() {
    if (
      !window.confirm(
        `Bạn có chắc muốn xoá album "${album.title}"? (Ảnh gốc trên Google Drive của bạn sẽ KHÔNG bị xoá.)`
      )
    ) {
      return;
    }
    setDeleting(true);
    try {
      const res = await fetch(`/api/albums/${album.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Xoá thất bại.");
      router.push("/dashboard");
      router.refresh();
    } catch {
      pushToast("error", "Không thể xoá album.");
      setDeleting(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <TopNav studioName={studioName} />

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
        {/* Back + Header */}
        <div className="mb-6">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-medium hover:text-[#ef4444] transition-colors"
            style={{ color: "var(--text-secondary)" }}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Quay lại danh sách Album</span>
          </Link>

          <div className="mt-3 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                  {album.title}
                </h1>
                {album.is_locked === 1 ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 px-3 py-1 text-xs font-semibold text-emerald-400">
                    <Lock className="h-3 w-3" />
                    {album.locked_by === "client"
                      ? "Khách đã chốt"
                      : "Đã khoá"}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 border border-sky-500/30 px-3 py-1 text-xs font-semibold text-sky-400">
                    Đang mở chọn ảnh
                  </span>
                )}
              </div>

              <div
                className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs"
                style={{ color: "var(--text-secondary)" }}
              >
                <span>{photos.length} ảnh</span>
                <span>•</span>
                <span className="font-semibold text-red-400">
                  {heartedPhotos.length}
                  {album.max_selections ? `/${album.max_selections}` : ""} ảnh
                  được thả tim
                </span>
                {album.client_name && (
                  <>
                    <span>•</span>
                    <span>Khách: {album.client_name}</span>
                  </>
                )}
                {album.source === "google_drive" && (
                  <>
                    <span>•</span>
                    <a
                      href={album.drive_folder_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 hover:underline"
                    >
                      <HardDrive className="h-3 w-3" />
                      <span>Mở thư mục Drive</span>
                    </a>
                  </>
                )}
              </div>
            </div>

            {/* Quick Action Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyClientLink}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#e53935] px-4 text-xs font-semibold text-white shadow-md shadow-red-600/20 hover:bg-[#ef4444] transition-colors cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>Copy link gửi khách</span>
              </button>

              <Link
                href={`/g/${album.slug}`}
                target="_blank"
                className="inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium hover:bg-white/5 transition-colors"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--text-primary)",
                }}
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Xem như khách</span>
              </Link>

              {album.source === "google_drive" && (
                <button
                  type="button"
                  disabled={syncing}
                  onClick={handleSyncDrive}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium hover:bg-white/5 transition-colors disabled:opacity-60 cursor-pointer"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-subtle)",
                    color: "var(--text-primary)",
                  }}
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`}
                  />
                  <span>{syncing ? "Đang đồng bộ..." : "Đồng bộ Drive"}</span>
                </button>
              )}

              <button
                type="button"
                disabled={togglingPortfolio}
                onClick={handleTogglePortfolio}
                className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors cursor-pointer ${
                  album.is_public_portfolio === 1
                    ? "border-indigo-500/50 bg-indigo-500/15 text-indigo-300 hover:bg-indigo-500/25"
                    : "hover:bg-white/5"
                }`}
                style={
                  album.is_public_portfolio === 1
                    ? undefined
                    : {
                        backgroundColor: "var(--bg-surface)",
                        borderColor: "var(--border-subtle)",
                        color: "var(--text-primary)",
                      }
                }
                title="Bật để hiển thị bộ ảnh này trên trang chủ Portfolio công khai"
              >
                <Globe className="h-3.5 w-3.5" />
                <span>
                  {album.is_public_portfolio === 1
                    ? "Đang hiện trên Portfolio"
                    : "Đưa lên Portfolio"}
                </span>
              </button>

              <button
                type="button"
                disabled={togglingLock}
                onClick={handleToggleLock}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium hover:bg-white/5 transition-colors cursor-pointer"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--text-primary)",
                }}
              >
                {album.is_locked === 1 ? (
                  <>
                    <Unlock className="h-3.5 w-3.5 text-emerald-400" />
                    <span>Mở khoá</span>
                  </>
                ) : (
                  <>
                    <Lock className="h-3.5 w-3.5 text-amber-400" />
                    <span>Khoá album</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setCoverPickerOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium hover:bg-white/5 transition-colors cursor-pointer"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--text-primary)",
                }}
              >
                <ImageIcon className="h-3.5 w-3.5 text-sky-400" />
                <span>Đổi ảnh bìa</span>
              </button>

              <button
                type="button"
                onClick={() => setEditOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium hover:bg-white/5 transition-colors cursor-pointer"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--text-secondary)",
                }}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Cài đặt</span>
              </button>
            </div>
          </div>
        </div>

        {/* Lightroom / Capture One Export Panel */}
        <section
          className="mb-6 rounded-2xl border p-4 sm:p-5"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor:
              heartedPhotos.length > 0
                ? "rgba(229,57,53,0.35)"
                : "var(--border-subtle)",
          }}
        >
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#e53935]/15 text-[#ef4444]">
                <Heart className="h-5 w-5 fill-[#ef4444]" />
              </div>
              <div>
                <div className="text-sm font-bold">
                  Xuất danh sách ảnh khách đã chọn ({heartedPhotos.length}
                  {album.max_selections ? `/${album.max_selections}` : ""} ảnh)
                </div>
                <p
                  className="text-xs mt-0.5"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Copy nhanh tên file để dán thẳng vào Lightroom (Filter → Text
                  → Filename → Contains) hoặc Capture One.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={exportFormat}
                onChange={(e) =>
                  setExportFormat(e.target.value as ExportFormat)
                }
                className="h-9 rounded-xl border px-3 text-xs font-medium outline-none cursor-pointer"
                style={{
                  backgroundColor: "var(--bg-surface-2)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--text-primary)",
                }}
                aria-label="Định dạng xuất tên file"
              >
                <option value="lightroom_no_ext">
                  Lightroom (bỏ đuôi — khớp cả file RAW)
                </option>
                <option value="lightroom_comma">
                  Lightroom (có đuôi, ngăn dấu phẩy)
                </option>
                <option value="newline">Capture One / Mỗi dòng 1 file</option>
                <option value="windows_or">Windows Explorer (OR)</option>
              </select>

              <button
                type="button"
                disabled={heartedPhotos.length === 0}
                onClick={handleCopyExport}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#e53935] px-4 text-xs font-semibold text-white hover:bg-[#ef4444] disabled:opacity-40 transition-colors cursor-pointer"
              >
                {copiedExport ? (
                  <>
                    <ClipboardCheck className="h-4 w-4" />
                    <span>Đã copy!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy tên file</span>
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={heartedPhotos.length === 0}
                onClick={handleDownloadTxt}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium hover:bg-white/5 disabled:opacity-40 cursor-pointer"
                style={{
                  borderColor: "var(--border-subtle)",
                  color: "var(--text-primary)",
                }}
              >
                <Download className="h-3.5 w-3.5" />
                <span>Tải .txt</span>
              </button>

              {heartedPhotos.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowExportPreview((v) => !v)}
                  className="text-xs underline-offset-2 hover:underline px-2 cursor-pointer"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {showExportPreview ? "Ẩn chuỗi" : "Xem chuỗi"}
                </button>
              )}
            </div>
          </div>

          {showExportPreview && heartedPhotos.length > 0 && (
            <textarea
              readOnly
              value={exportText}
              rows={3}
              onFocus={(e) => e.currentTarget.select()}
              className="mt-3 w-full rounded-xl border p-3 font-mono text-xs outline-none"
              style={{
                backgroundColor: "var(--bg-surface-2)",
                borderColor: "var(--border-subtle)",
                color: "var(--text-primary)",
              }}
            />
          )}
        </section>

        {/* Filter & Search Bar */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div
            className="inline-flex items-center gap-1 rounded-full p-1"
            style={{ backgroundColor: "var(--bg-pill)" }}
          >
            {(
              [
                ["all", `Tất cả (${photos.length})`],
                ["hearted", `Đã thả tim (${heartedPhotos.length})`],
                [
                  "unhearted",
                  `Chưa chọn (${photos.length - heartedPhotos.length})`,
                ],
              ] as [PhotoFilter, string][]
            ).map(([key, label]) => {
              const active = filter === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  className="rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer"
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

          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2"
              style={{ color: "var(--text-muted)" }}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm tên file ảnh..."
              className="h-9 w-full rounded-full border pl-9 pr-3.5 text-xs outline-none focus:border-red-500/60"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-subtle)",
                color: "var(--text-primary)",
              }}
            />
          </div>
        </div>

        {/* Photo Grid */}
        {visiblePhotos.length === 0 ? (
          <div
            className="rounded-2xl border border-dashed py-16 text-center text-sm"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
              color: "var(--text-secondary)",
            }}
          >
            {filter === "hearted"
              ? "Khách chưa thả tim ảnh nào trong album này."
              : "Không có ảnh nào khớp với bộ lọc hiện tại."}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {visiblePhotos.map((photo, index) => {
              const isHearted = photo.is_hearted === 1;
              const isCover = album.cover_photo_id === photo.id;
              return (
                <div
                  key={photo.id}
                  className={`group relative overflow-hidden rounded-xl border transition-all ${
                    isHearted
                      ? "ring-2 ring-[#e53935] border-[#e53935]"
                      : "hover:border-white/25"
                  }`}
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: isHearted
                      ? "#e53935"
                      : "var(--border-subtle)",
                  }}
                >
                  <div
                    className="relative aspect-[4/3] w-full overflow-hidden cursor-pointer"
                    style={{ backgroundColor: "var(--bg-surface-2)" }}
                    onClick={() => setLightboxIndex(index)}
                  >
                    <img
                      src={getClientPhotoUrl(photo, 600)}
                      alt={photo.filename}
                      loading="lazy"
                      className="h-full w-full object-cover object-[50%_20%] transition-transform duration-300 group-hover:scale-[1.03]"
                    />

                    {/* Heart Button */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleHeart(photo);
                      }}
                      className={`absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-md transition-all cursor-pointer ${
                        isHearted
                          ? "bg-[#e53935] text-white shadow-md"
                          : "bg-black/55 text-white/85 hover:bg-black/80"
                      }`}
                      title={isHearted ? "Bỏ tim" : "Thả tim"}
                    >
                      <Heart
                        className={`h-4 w-4 ${isHearted ? "fill-white" : ""}`}
                      />
                    </button>

                    {/* Cover Badge / Button */}
                    {isCover ? (
                      <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-emerald-500/90 px-2 py-0.5 text-[10px] font-semibold text-white">
                        <Check className="h-2.5 w-2.5" />
                        Bìa
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSetCover(photo);
                        }}
                        className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-black/65 px-2 py-1 text-[10px] font-medium text-white opacity-0 transition-opacity group-hover:opacity-100 hover:bg-black/90 cursor-pointer"
                      >
                        <ImageIcon className="h-3 w-3" />
                        <span>Đặt bìa</span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 px-2.5 py-2">
                    <span
                      className="truncate text-[11px] font-medium"
                      style={{ color: "var(--text-secondary)" }}
                      title={photo.filename}
                    >
                      {photo.filename}
                    </span>
                    {isHearted && (
                      <span className="shrink-0 text-[10px] font-semibold text-red-400">
                        Đã chọn
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Lightbox */}
      {lightboxIndex !== null && (
        <PhotoLightbox
          photos={visiblePhotos}
          currentIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onNavigate={setLightboxIndex}
          onToggleHeart={handleToggleHeart}
          isLocked={false}
          canSetCover
          coverPhotoId={album.cover_photo_id}
          onSetCover={handleSetCover}
          heartedCount={heartedPhotos.length}
          maxSelections={album.max_selections}
        />
      )}

      {/* Edit Album Modal */}
      {editOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditOpen(false);
          }}
        >
          <div
            className="w-full max-w-md rounded-2xl border shadow-2xl overflow-hidden"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-strong)",
            }}
          >
            <div
              className="flex items-center justify-between border-b px-5 py-4"
              style={{ borderColor: "var(--border-subtle)" }}
            >
              <h2 className="text-base font-bold">Cài đặt album</h2>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/10 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="p-5 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Tên album
                </label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full rounded-xl border px-3.5 py-2 text-sm outline-none focus:border-red-500/70"
                  style={{
                    backgroundColor: "var(--bg-surface-2)",
                    borderColor: "var(--border-subtle)",
                    color: "var(--text-primary)",
                  }}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Tên khách hàng
                </label>
                <input
                  type="text"
                  value={editClientName}
                  onChange={(e) => setEditClientName(e.target.value)}
                  className="w-full rounded-xl border px-3.5 py-2 text-sm outline-none focus:border-red-500/70"
                  style={{
                    backgroundColor: "var(--bg-surface-2)",
                    borderColor: "var(--border-subtle)",
                    color: "var(--text-primary)",
                  }}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Giới hạn số ảnh chọn
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10000}
                    value={editMaxSelections}
                    onChange={(e) => setEditMaxSelections(e.target.value)}
                    placeholder="Không giới hạn"
                    className="w-full rounded-xl border px-3.5 py-2 text-sm outline-none focus:border-red-500/70"
                    style={{
                      backgroundColor: "var(--bg-surface-2)",
                      borderColor: "var(--border-subtle)",
                      color: "var(--text-primary)",
                    }}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Ngày hết hạn
                  </label>
                  <input
                    type="date"
                    value={editExpiresAt}
                    onChange={(e) => setEditExpiresAt(e.target.value)}
                    className="w-full rounded-xl border px-3.5 py-2 text-sm outline-none focus:border-red-500/70"
                    style={{
                      backgroundColor: "var(--bg-surface-2)",
                      borderColor: "var(--border-subtle)",
                      color: "var(--text-primary)",
                    }}
                  />
                </div>
              </div>

              <div
                className="flex items-center justify-between border-t pt-4"
                style={{ borderColor: "var(--border-subtle)" }}
              >
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleDeleteAlbum}
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold text-red-400 hover:bg-red-500/10 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{deleting ? "Đang xoá..." : "Xoá album"}</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditOpen(false)}
                    className="rounded-full border px-4 py-2 text-xs font-medium cursor-pointer"
                    style={{ borderColor: "var(--border-subtle)" }}
                  >
                    Huỷ
                  </button>
                  <button
                    type="submit"
                    disabled={savingEdit}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#e53935] px-4 py-2 text-xs font-semibold text-white hover:bg-[#ef4444] cursor-pointer"
                  >
                    {savingEdit && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    <span>Lưu thay đổi</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      <CoverPickerModal
        album={coverPickerOpen ? album : null}
        photos={photos}
        onClose={() => setCoverPickerOpen(false)}
        onUpdated={(updated) => {
          setAlbum(updated);
          pushToast("success", "Đã cập nhật ảnh bìa album!");
        }}
      />

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}
