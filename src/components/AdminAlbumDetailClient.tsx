"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronLeft,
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
  Send,
  Sun,
  Moon,
  ArrowUpDown,
  FileText,
  Filter,
  CheckCircle2,
  ChevronDown,
} from "lucide-react";
import type { AlbumWithStats, ExportFormat, Photo } from "@/lib/types";
import {
  formatSelectedFilenames,
  getClientPhotoUrl,
  handleDriveImageError,
} from "@/lib/client-utils";
import { PhotoLightbox } from "./PhotoLightbox";
import { CoverPickerModal } from "./CoverPickerModal";
import { ToastContainer, type ToastItem } from "./Toast";

type PhotoFilter = "all" | "hearted" | "unhearted";
type PhotoSort = "name_asc" | "name_desc" | "hearted_first";

function formatShortDate(iso: string | null): string {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const yyyy = d.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  } catch {
    return "";
  }
}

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
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [filter, setFilter] = useState<PhotoFilter>("all");
  const [sortBy, setSortBy] = useState<PhotoSort>("name_asc");
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showExportMenu, setShowExportMenu] = useState(false);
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
  const exportMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("shotpics_theme");
      if (saved === "light") {
        setTheme("light");
        document.documentElement.setAttribute("data-theme", "light");
      } else {
        setTheme("dark");
        document.documentElement.removeAttribute("data-theme");
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        exportMenuRef.current &&
        !exportMenuRef.current.contains(e.target as Node)
      ) {
        setShowExportMenu(false);
      }
    }
    if (showExportMenu) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [showExportMenu]);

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
    const list = photos.filter((p) => {
      if (filter === "hearted" && p.is_hearted !== 1) return false;
      if (filter === "unhearted" && p.is_hearted === 1) return false;
      if (q && !p.filename.toLowerCase().includes(q)) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "name_desc") {
        return b.filename.localeCompare(a.filename, undefined, {
          numeric: true,
          sensitivity: "base",
        });
      }
      if (sortBy === "hearted_first") {
        if (b.is_hearted !== a.is_hearted) return b.is_hearted - a.is_hearted;
      }
      return a.filename.localeCompare(b.filename, undefined, {
        numeric: true,
        sensitivity: "base",
      });
    });
  }, [photos, filter, searchQuery, sortBy]);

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
      pushToast("success", "Đã copy link gửi khách chọn ảnh!");
    } catch {
      pushToast("error", "Không thể copy tự động.");
    }
  }

  async function handleCopyExport(formatOverride?: ExportFormat) {
    if (heartedPhotos.length === 0) {
      pushToast("info", "Khách chưa thả tim ảnh nào trong album này.");
      return;
    }
    const fmt = formatOverride || exportFormat;
    const text = formatSelectedFilenames(
      heartedPhotos.map((p) => p.filename),
      fmt
    );
    try {
      await navigator.clipboard.writeText(text);
      setCopiedExport(true);
      setShowExportMenu(false);
      pushToast(
        "success",
        `Đã copy ${heartedPhotos.length} tên file! Dán thẳng vào bộ lọc Lightroom / Capture One.`
      );
      setTimeout(() => setCopiedExport(false), 2500);
    } catch {
      setShowExportPreview(true);
      setShowExportMenu(false);
      pushToast("info", "Đã mở khung xem trước để bạn copy thủ công.");
    }
  }

  function handleDownloadTxt() {
    if (heartedPhotos.length === 0) {
      pushToast("info", "Chưa có ảnh nào được thả tim để tải danh sách.");
      return;
    }
    const blob = new Blob([exportText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${album.slug}-selected-${heartedPhotos.length}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setShowExportMenu(false);
    pushToast("success", "Đã tải file danh sách ảnh đã chọn (.txt).");
  }

  async function handleSyncDrive() {
    if (album.source === "demo") {
      pushToast("info", "Album mẫu không đồng bộ Google Drive.");
      return;
    }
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
          `Cập nhật xong: ${data.sync.total} ảnh (+${data.sync.added} mới, -${data.sync.removed} đã xoá).`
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
          : "Đã mở khoá album! Khách có thể tiếp tục thả/bỏ tim."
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
          ? "Đã đưa album lên trang chủ Portfolio công khai!"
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

  const coverUrl = album.cover_photo
    ? getClientPhotoUrl(album.cover_photo, 1600)
    : null;
  const lastUpdatedStr = formatShortDate(
    album.last_synced_at || album.updated_at || album.created_at
  );

  return (
    <div className="min-h-screen flex flex-col">
      {/* Shotpik-style Top Navigation Bar */}
      <header
        className="sticky top-0 z-40 border-b backdrop-blur-xl"
        style={{
          backgroundColor:
            theme === "dark" ? "rgba(11,11,13,0.9)" : "rgba(255,255,255,0.92)",
          borderColor: "var(--border-subtle)",
        }}
      >
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6">
          <Link
            href="/dashboard"
            className="inline-flex h-8 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors hover:bg-white/10"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
              color: "var(--text-primary)",
            }}
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            <span>Quay về trang quản lý</span>
          </Link>

          <Link
            href="/dashboard"
            className="hidden sm:block text-base font-extrabold tracking-tight"
          >
            {studioName}
          </Link>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors hover:bg-white/10"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-subtle)",
                color: "var(--text-secondary)",
              }}
            >
              <Globe className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Portfolio</span>
            </Link>

            <button
              type="button"
              onClick={toggleTheme}
              className="flex h-8 w-8 items-center justify-center rounded-full border transition-colors hover:bg-white/10 cursor-pointer"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-subtle)",
                color: "var(--text-secondary)",
              }}
              title={
                theme === "dark" ? "Chuyển giao diện sáng" : "Chuyển giao diện tối"
              }
            >
              {theme === "dark" ? (
                <Sun className="h-3.5 w-3.5" />
              ) : (
                <Moon className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-5 sm:px-6">
        {/* Shotpik-style Unified Hero Banner + Meta + Action Card */}
        <section
          className="rounded-2xl border p-3.5 sm:p-4"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-subtle)",
          }}
        >
          {/* Wide Cinematic Cover Banner */}
          <div className="relative h-36 sm:h-48 w-full overflow-hidden rounded-xl bg-[#18181f]">
            {coverUrl && album.cover_photo ? (
              <img
                src={coverUrl}
                alt={album.title}
                referrerPolicy="no-referrer"
                onError={(e) =>
                  handleDriveImageError(e, album.cover_photo!, 1600)
                }
                className="h-full w-full object-cover object-[50%_22%]"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center opacity-20">
                <ImageIcon className="h-12 w-12" />
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/35 to-black/25" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />

            {/* Top-right: Thay đổi ảnh bìa */}
            <button
              type="button"
              onClick={() => setCoverPickerOpen(true)}
              className="absolute right-3.5 top-3.5 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/50 px-3.5 py-1.5 text-xs font-medium text-white backdrop-blur-md transition-all hover:bg-black/75 cursor-pointer"
            >
              <ImageIcon className="h-3.5 w-3.5" />
              <span>Thay đổi ảnh bìa</span>
            </button>

            {/* Bottom-left: Client Name + Album Title */}
            <div className="absolute bottom-4 left-5 right-5">
              {album.client_name && (
                <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-white/70">
                  {album.client_name}
                </p>
              )}
              <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-white drop-shadow">
                {album.title}
              </h1>
            </div>
          </div>

          {/* Row 1: Metadata + Primary Action Pills */}
          <div className="mt-3.5 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div
              className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs"
              style={{ color: "var(--text-secondary)" }}
            >
              {album.client_name && (
                <span>
                  Khách hàng{" "}
                  <strong style={{ color: "var(--text-primary)" }}>
                    {album.client_name}
                  </strong>
                </span>
              )}
              {lastUpdatedStr && (
                <span>Cập nhật gần nhất {lastUpdatedStr}</span>
              )}
              {album.source === "google_drive" ? (
                <a
                  href={album.drive_folder_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 hover:underline"
                >
                  <HardDrive className="h-3.5 w-3.5" />
                  <span>Google Drive</span>
                </a>
              ) : (
                <span className="inline-flex items-center gap-1">
                  <HardDrive className="h-3.5 w-3.5" />
                  <span>Album mẫu</span>
                </span>
              )}
              {album.is_locked === 1 ? (
                <span className="inline-flex items-center gap-1 font-medium text-amber-400">
                  <Lock className="h-3.5 w-3.5" />
                  <span>
                    {album.locked_by === "client"
                      ? "Khách đã chốt & khoá"
                      : "Album đã khoá"}
                  </span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 font-medium text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Khách đang xem được</span>
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={togglingPortfolio}
                onClick={handleTogglePortfolio}
                className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors cursor-pointer ${
                  album.is_public_portfolio === 1
                    ? "border-indigo-500/50 bg-indigo-500/15 text-indigo-300 hover:bg-indigo-500/25"
                    : "hover:bg-white/10"
                }`}
                style={
                  album.is_public_portfolio === 1
                    ? undefined
                    : {
                        backgroundColor: "var(--bg-surface-2)",
                        borderColor: "var(--border-subtle)",
                        color: "var(--text-primary)",
                      }
                }
              >
                <Globe className="h-3.5 w-3.5" />
                <span>
                  {album.is_public_portfolio === 1
                    ? "Trên Portfolio"
                    : "Đưa lên Portfolio"}
                </span>
              </button>

              <Link
                href={`/g/${album.slug}`}
                target="_blank"
                className="inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors hover:bg-white/10"
                style={{
                  backgroundColor: "var(--bg-surface-2)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--text-primary)",
                }}
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Xem như khách</span>
              </Link>

              <button
                type="button"
                onClick={() => {
                  setEditTitle(album.title);
                  setEditClientName(album.client_name);
                  setEditMaxSelections(
                    album.max_selections ? String(album.max_selections) : ""
                  );
                  setEditExpiresAt(
                    album.expires_at ? album.expires_at.slice(0, 10) : ""
                  );
                  setEditOpen(true);
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors hover:bg-white/10 cursor-pointer"
                style={{
                  backgroundColor: "var(--bg-surface-2)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--text-primary)",
                }}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Tuỳ chỉnh album</span>
              </button>

              <button
                type="button"
                onClick={handleCopyClientLink}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#e53935] px-4 text-xs font-semibold text-white shadow-md shadow-red-600/25 transition-colors hover:bg-[#ef4444] cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Gửi album</span>
              </button>
            </div>
          </div>
        </section>

        {/* Shotpik-style Sticky Secondary Pill Toolbar (sticky on desktop, natural flow on small phones for spacious browsing) */}
        <div
          className="sm:sticky sm:top-14 z-30 -mx-4 mt-3 px-4 py-3 sm:-mx-6 sm:px-6 backdrop-blur-xl"
          style={{
            backgroundColor:
              theme === "dark"
                ? "rgba(11,11,13,0.88)"
                : "rgba(247,247,249,0.92)",
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            {/* Left Group: Ảnh gửi pill + Photo / Heart counters */}
            <div className="flex flex-wrap items-center gap-2">
              <div
                className="inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-xs font-semibold"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  borderColor: "var(--border-subtle)",
                }}
              >
                <span>Ảnh gửi</span>
                <span className="rounded-full bg-[#e53935] px-2 py-0.5 text-[11px] font-bold text-white leading-none">
                  {photos.length}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setFilter("all")}
                className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
                  filter === "all"
                    ? "bg-white text-black border-white"
                    : "hover:bg-white/10"
                }`}
                style={
                  filter === "all"
                    ? undefined
                    : {
                        backgroundColor: "var(--bg-surface)",
                        borderColor: "var(--border-subtle)",
                        color: "var(--text-primary)",
                      }
                }
              >
                <ImageIcon className="h-3.5 w-3.5" />
                <span>{photos.length}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setFilter(filter === "hearted" ? "all" : "hearted")
                }
                className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
                  filter === "hearted"
                    ? "bg-[#e53935] text-white border-[#e53935]"
                    : "hover:bg-white/10"
                }`}
                style={
                  filter === "hearted"
                    ? undefined
                    : {
                        backgroundColor: "var(--bg-surface)",
                        borderColor: "var(--border-subtle)",
                        color: "var(--text-primary)",
                      }
                }
                title="Lọc các ảnh khách đã thả tim"
              >
                <Heart
                  className={`h-3.5 w-3.5 ${
                    filter === "hearted"
                      ? "fill-white text-white"
                      : "fill-[#e53935] text-[#e53935]"
                  }`}
                />
                <span>
                  {heartedPhotos.length}
                  {album.max_selections ? `/${album.max_selections}` : ""}
                </span>
              </button>
            </div>

            {/* Right Group: Pill Action Clusters (Cập nhật / Khoá + Danh sách Lightroom / Lọc file / Tải xuống) */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Cluster 1: Sync + Lock */}
              <div
                className="inline-flex h-9 items-center rounded-full border p-0.5"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  borderColor: "var(--border-subtle)",
                }}
              >
                {album.source === "google_drive" && (
                  <button
                    type="button"
                    disabled={syncing}
                    onClick={handleSyncDrive}
                    className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors hover:bg-white/10 disabled:opacity-50 cursor-pointer"
                    style={{ color: "var(--text-primary)" }}
                    title="Đồng bộ lại ảnh từ thư mục Google Drive"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`}
                    />
                    <span>{syncing ? "Đang tải..." : "Cập nhật"}</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={togglingLock}
                  onClick={handleToggleLock}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors hover:bg-white/10 cursor-pointer"
                  style={{ color: "var(--text-primary)" }}
                >
                  {album.is_locked === 1 ? (
                    <>
                      <Unlock className="h-3.5 w-3.5 text-emerald-400" />
                      <span>Mở khoá</span>
                    </>
                  ) : (
                    <>
                      <Lock className="h-3.5 w-3.5" />
                      <span>Khoá</span>
                    </>
                  )}
                </button>
              </div>

              {/* Cluster 2: Danh sách Lightroom + Lọc file + Tải xuống */}
              <div
                className="inline-flex h-9 items-center rounded-full border p-0.5"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  borderColor: "var(--border-subtle)",
                }}
              >
                {/* Lightroom Export Dropdown */}
                <div className="relative" ref={exportMenuRef}>
                  <button
                    type="button"
                    onClick={() => setShowExportMenu((v) => !v)}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors hover:bg-white/10 cursor-pointer ${
                      heartedPhotos.length > 0 ? "text-red-400 font-semibold" : ""
                    }`}
                  >
                    {copiedExport ? (
                      <ClipboardCheck className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <FileText className="h-3.5 w-3.5" />
                    )}
                    <span>
                      Danh sách{" "}
                      {heartedPhotos.length > 0
                        ? `(${heartedPhotos.length})`
                        : ""}
                    </span>
                    <ChevronDown className="h-3 w-3 opacity-70" />
                  </button>

                  {showExportMenu && (
                    <div
                      className="absolute right-0 mt-2 w-72 rounded-2xl border p-2 shadow-2xl z-50"
                      style={{
                        backgroundColor: "var(--bg-surface)",
                        borderColor: "var(--border-strong)",
                      }}
                    >
                      <div className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider opacity-60">
                        Copy tên file đã thả tim ({heartedPhotos.length} ảnh)
                      </div>
                      {(
                        [
                          [
                            "lightroom_no_ext",
                            "Lightroom (bỏ đuôi — khớp cả RAW)",
                            "IMG_2041, IMG_2045",
                          ],
                          [
                            "lightroom_comma",
                            "Lightroom (có đuôi, dấu phẩy)",
                            "IMG_2041.JPG, IMG_2045.JPG",
                          ],
                          [
                            "newline",
                            "Capture One (mỗi dòng 1 file)",
                            "Xuống dòng từng ảnh",
                          ],
                          [
                            "windows_or",
                            "Tìm trong Windows Explorer",
                            '"IMG_2041" OR "IMG_2045"',
                          ],
                        ] as [ExportFormat, string, string][]
                      ).map(([fmt, label, hint]) => (
                        <button
                          key={fmt}
                          type="button"
                          onClick={() => {
                            setExportFormat(fmt);
                            handleCopyExport(fmt);
                          }}
                          className="flex w-full flex-col rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-white/10 cursor-pointer"
                        >
                          <span className="flex items-center justify-between text-xs font-semibold">
                            <span>{label}</span>
                            <Copy className="h-3 w-3 opacity-60" />
                          </span>
                          <span className="text-[10px] opacity-55 mt-0.5 font-mono">
                            {hint}
                          </span>
                        </button>
                      ))}

                      <div
                        className="my-1.5 border-t"
                        style={{ borderColor: "var(--border-subtle)" }}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setShowExportPreview((v) => !v);
                          setShowExportMenu(false);
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium hover:bg-white/10 cursor-pointer"
                      >
                        <FileText className="h-3.5 w-3.5 opacity-70" />
                        <span>
                          {showExportPreview
                            ? "Ẩn khung xem chuỗi tên file"
                            : "Xem trước chuỗi tên file"}
                        </span>
                      </button>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setShowSearch((v) => !v)}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors hover:bg-white/10 cursor-pointer ${
                    showSearch || searchQuery ? "bg-white/15" : ""
                  }`}
                  style={{ color: "var(--text-primary)" }}
                >
                  <Filter className="h-3.5 w-3.5" />
                  <span>Lọc file</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadTxt}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors hover:bg-white/10 cursor-pointer"
                  style={{ color: "var(--text-primary)" }}
                  title="Tải danh sách tên file đã chọn (.txt)"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Tải .txt</span>
                </button>
              </div>
            </div>
          </div>

          {/* Expandable Search Input */}
          {showSearch && (
            <div className="mt-2.5 flex items-center gap-2">
              <div className="relative flex-1 max-w-sm">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2"
                  style={{ color: "var(--text-muted)" }}
                />
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Nhập tên file cần tìm (VD: IMG_2041)..."
                  className="h-9 w-full rounded-full border pl-9 pr-8 text-xs outline-none focus:border-red-500/60"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-subtle)",
                    color: "var(--text-primary)",
                  }}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Expandable Export String Preview */}
          {showExportPreview && heartedPhotos.length > 0 && (
            <div
              className="mt-2.5 rounded-xl border p-3"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-strong)",
              }}
            >
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="font-semibold">
                  Chuỗi tên file đã chọn ({heartedPhotos.length} ảnh)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopyExport()}
                    className="inline-flex items-center gap-1 rounded-full bg-[#e53935] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#ef4444] cursor-pointer"
                  >
                    <Copy className="h-3 w-3" />
                    <span>Copy ngay</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowExportPreview(false)}
                    className="opacity-60 hover:opacity-100 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <textarea
                readOnly
                value={exportText}
                rows={2}
                onFocus={(e) => e.currentTarget.select()}
                className="w-full rounded-lg border p-2.5 font-mono text-xs outline-none"
                style={{
                  backgroundColor: "var(--bg-surface-2)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--text-primary)",
                }}
              />
            </div>
          )}

          {/* Sub-bar: Tabs (Tất cả / Đã thả tim / Chưa chọn) + Sort */}
          <div
            className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t pt-2.5"
            style={{ borderColor: "var(--border-subtle)" }}
          >
            <div className="flex items-center gap-5 text-xs font-medium">
              {(
                [
                  ["all", "Tất cả"],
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
                    className="relative pb-1 transition-colors cursor-pointer"
                    style={{
                      color: active
                        ? "var(--text-primary)"
                        : "var(--text-muted)",
                      fontWeight: active ? 700 : 500,
                    }}
                  >
                    {label}
                    {active && (
                      <span className="absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-[#e53935]" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 text-xs">
              <ArrowUpDown
                className="h-3.5 w-3.5"
                style={{ color: "var(--text-muted)" }}
              />
              <span style={{ color: "var(--text-muted)" }}>Sắp xếp:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as PhotoSort)}
                className="bg-transparent text-xs font-semibold outline-none cursor-pointer"
                style={{ color: "var(--text-primary)" }}
              >
                <option value="name_asc" className="bg-[#141418] text-white">
                  Tên ảnh A → Z
                </option>
                <option value="name_desc" className="bg-[#141418] text-white">
                  Tên ảnh Z → A
                </option>
                <option
                  value="hearted_first"
                  className="bg-[#141418] text-white"
                >
                  Ảnh thả tim lên đầu
                </option>
              </select>
            </div>
          </div>
        </div>

        {/* Shotpik-style 4-column Natural-Ratio Masonry Photo Grid */}
        {visiblePhotos.length === 0 ? (
          <div
            className="mt-4 rounded-2xl border border-dashed py-16 text-center text-sm"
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
          <div className="mt-2 columns-2 gap-3 sm:columns-3 lg:columns-4 space-y-3">
            {visiblePhotos.map((photo, index) => {
              const isHearted = photo.is_hearted === 1;
              const isCover = album.cover_photo_id === photo.id;
              const driveViewUrl =
                album.source === "google_drive"
                  ? `https://drive.google.com/uc?export=download&id=${encodeURIComponent(
                      photo.drive_file_id
                    )}`
                  : getClientPhotoUrl(photo, 2000);

              return (
                <div
                  key={photo.id}
                  onClick={() => setLightboxIndex(index)}
                  className={`group relative break-inside-avoid overflow-hidden rounded-xl cursor-pointer transition-all duration-200 ${
                    isHearted
                      ? "ring-2 ring-[#e53935] shadow-lg shadow-red-900/25"
                      : ""
                  }`}
                  style={{ backgroundColor: "var(--bg-surface-2)" }}
                >
                  <img
                    src={getClientPhotoUrl(photo, 800)}
                    alt={photo.filename}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onError={(e) => handleDriveImageError(e, photo, 800)}
                    className="block w-full h-auto object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                  />

                  {/* Subtle hover gradient */}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-black/55 opacity-0 transition-opacity duration-200 group-hover:opacity-100" />

                  {/* Top-left: Subtle Heart Toggle (matching Shotpik top-left star/heart placement) */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleHeart(photo);
                    }}
                    className={`absolute left-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full transition-all cursor-pointer ${
                      isHearted
                        ? "bg-[#e53935] text-white shadow-md scale-100"
                        : "bg-black/30 text-white/85 backdrop-blur-sm opacity-80 group-hover:opacity-100 hover:bg-black/60"
                    }`}
                    title={isHearted ? "Bỏ tim" : "Thả tim"}
                  >
                    <Heart
                      className={`h-4 w-4 ${isHearted ? "fill-white" : ""}`}
                    />
                  </button>

                  {/* Top-right: Cover indicator / Set as cover on hover */}
                  {isCover ? (
                    <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-emerald-500/90 px-2.5 py-0.5 text-[10px] font-bold text-white shadow">
                      <Check className="h-3 w-3" />
                      Ảnh bìa
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSetCover(photo);
                      }}
                      className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-medium text-white backdrop-blur-sm opacity-0 transition-opacity group-hover:opacity-100 hover:bg-black/80 cursor-pointer"
                    >
                      <ImageIcon className="h-3 w-3" />
                      <span>Đặt bìa</span>
                    </button>
                  )}

                  {/* Bottom-left: Filename cleanly revealed on hover */}
                  <span className="pointer-events-none absolute bottom-2.5 left-3 right-12 truncate text-[11px] font-medium text-white/95 drop-shadow opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                    {photo.filename}
                  </span>

                  {/* Bottom-right: Circular white Download button (just like Shotpik!) */}
                  <a
                    href={driveViewUrl}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="absolute bottom-2.5 right-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-zinc-900 shadow-md transition-transform hover:scale-105 hover:bg-white"
                    title={`Tải ảnh gốc ${photo.filename}`}
                  >
                    <Download className="h-4 w-4" />
                  </a>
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
              <h2 className="text-base font-bold">Tuỳ chỉnh album</h2>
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
                    {savingEdit && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    )}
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
