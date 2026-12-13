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
  Loader2,
  Globe,
  CheckCircle2,
  Wand2,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  X,
  ChevronUp,
} from "lucide-react";
import type { AlbumWithStats } from "@/lib/types";
import {
  getAlbumEffectiveShootDate,
  getClientPhotoUrl,
  handleDriveImageError,
} from "@/lib/client-utils";
import { TopNav } from "./TopNav";
import { CreateAlbumModal } from "./CreateAlbumModal";
import { CoverPickerModal } from "./CoverPickerModal";
import { ToastContainer, type ToastItem } from "./Toast";

type FilterStatus =
  | "all"
  | "retouching"
  | "selecting"
  | "delivered"
  | "portfolio";
type SortOption =
  | "newest"
  | "shoot_newest"
  | "oldest"
  | "most_hearted"
  | "name_asc";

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
  const [selectedMonthKey, setSelectedMonthKey] = useState<string | null>(null);
  const [statsExpanded, setStatsExpanded] = useState(true);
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

  const retouchingCount = useMemo(
    () => albums.filter((a) => a.workflow_status === "retouching").length,
    [albums]
  );
  const selectingCount = useMemo(
    () => albums.filter((a) => a.workflow_status === "selecting").length,
    [albums]
  );
  const deliveredCount = useMemo(
    () => albums.filter((a) => a.workflow_status === "delivered").length,
    [albums]
  );
  const portfolioCount = useMemo(
    () => albums.filter((a) => a.is_public_portfolio === 1).length,
    [albums]
  );
  const lockedCount = useMemo(
    () => albums.filter((a) => a.is_locked === 1).length,
    [albums]
  );

  // Monthly show statistics based on real shoot_date (auto-parsed from title or manual)
  const nowDate = new Date();
  const currentYearNum = nowDate.getFullYear();
  const currentMonthNum = nowDate.getMonth() + 1;

  const availableYears = useMemo(() => {
    const set = new Set<number>([currentYearNum]);
    for (const a of albums) {
      const y = Number(getAlbumEffectiveShootDate(a).slice(0, 4));
      if (Number.isInteger(y) && y >= 2000 && y <= 2099) {
        set.add(y);
      }
    }
    return Array.from(set).sort((a, b) => a - b);
  }, [albums, currentYearNum]);

  const [selectedYear, setSelectedYear] = useState<number>(() => {
    if (initialAlbums.length > 0) {
      const years = initialAlbums
        .map((a) => Number(getAlbumEffectiveShootDate(a).slice(0, 4)))
        .filter((y) => Number.isInteger(y) && y >= 2000 && y <= 2099);
      if (years.length > 0) return Math.max(...years);
    }
    return currentYearNum;
  });

  const monthlyStats = useMemo(() => {
    const months = Array.from({ length: 12 }, (_, idx) => ({
      month: idx + 1,
      key: `${selectedYear}-${String(idx + 1).padStart(2, "0")}`,
      label: `T${idx + 1}`,
      count: 0,
      delivered: 0,
      retouching: 0,
    }));

    for (const a of albums) {
      const d = getAlbumEffectiveShootDate(a);
      const y = Number(d.slice(0, 4));
      const m = Number(d.slice(5, 7));
      if (y === selectedYear && m >= 1 && m <= 12) {
        months[m - 1].count += 1;
        if (a.workflow_status === "delivered") months[m - 1].delivered += 1;
        if (a.workflow_status === "retouching") months[m - 1].retouching += 1;
      }
    }

    const totalYear = months.reduce((sum, item) => sum + item.count, 0);
    const maxCount = Math.max(1, ...months.map((item) => item.count));
    const peak = months.reduce(
      (best, cur) => (cur.count > best.count ? cur : best),
      months[0]
    );
    const activeMonths = months.filter((item) => item.count > 0).length;

    const currentMonthKey = `${currentYearNum}-${String(currentMonthNum).padStart(2, "0")}`;
    const thisMonthCount = albums.filter(
      (a) => getAlbumEffectiveShootDate(a).slice(0, 7) === currentMonthKey
    ).length;

    const prevMonthDate = new Date(currentYearNum, currentMonthNum - 2, 1);
    const prevMonthKey = `${prevMonthDate.getFullYear()}-${String(
      prevMonthDate.getMonth() + 1
    ).padStart(2, "0")}`;
    const prevMonthCount = albums.filter(
      (a) => getAlbumEffectiveShootDate(a).slice(0, 7) === prevMonthKey
    ).length;

    return {
      months,
      totalYear,
      maxCount,
      peak,
      activeMonths,
      thisMonthCount,
      prevMonthCount,
    };
  }, [albums, selectedYear, currentYearNum, currentMonthNum]);

  const filteredAlbums = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = albums.filter((album) => {
      if (q) {
        const matchTitle = album.title.toLowerCase().includes(q);
        const matchClient = album.client_name.toLowerCase().includes(q);
        if (!matchTitle && !matchClient) return false;
      }

      if (selectedMonthKey) {
        const albumMonth = getAlbumEffectiveShootDate(album).slice(0, 7);
        if (albumMonth !== selectedMonthKey) return false;
      }

      if (statusFilter === "retouching")
        return album.workflow_status === "retouching";
      if (statusFilter === "selecting")
        return album.workflow_status === "selecting";
      if (statusFilter === "delivered")
        return album.workflow_status === "delivered";
      if (statusFilter === "portfolio") return album.is_public_portfolio === 1;
      return true;
    });

    list = [...list].sort((a, b) => {
      switch (sortBy) {
        case "shoot_newest":
          return getAlbumEffectiveShootDate(b).localeCompare(
            getAlbumEffectiveShootDate(a)
          );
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
  }, [albums, search, statusFilter, selectedMonthKey, sortBy]);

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
              {albums.length} album
              {retouchingCount > 0 ? (
                <>
                  {" "}
                  •{" "}
                  <span className="font-semibold text-amber-400">
                    {retouchingCount} cần retouch
                  </span>
                </>
              ) : null}
              {deliveredCount > 0 ? ` • ${deliveredCount} đã trả ảnh` : ""}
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
                <option value="newest">Sắp xếp: Mới tạo</option>
                <option value="shoot_newest">Sắp xếp: Ngày chụp mới nhất</option>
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

        {/* Action & Workflow Filter Pills Bar */}
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="flex items-center justify-between gap-2 sm:contents">
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-[#e53935] px-5 text-sm font-semibold text-white shadow-lg shadow-red-600/25 transition-all hover:bg-[#ef4444] active:scale-[0.98] cursor-pointer"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              <span>Tạo album</span>
            </button>

            {albums.length > 0 && selectedMonthKey && (
              <button
                type="button"
                onClick={() => setSelectedMonthKey(null)}
                className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-[#e53935] px-4 py-2 text-xs font-semibold text-white hover:bg-[#ef4444] cursor-pointer"
              >
                <span>Hiện tất cả tháng</span>
              </button>
            )}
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
                ["all", `Tất cả (${albums.length})`, false],
                [
                  "retouching",
                  `Cần retouch (${retouchingCount})`,
                  retouchingCount > 0,
                ],
                ["selecting", `Chờ chọn (${selectingCount})`, false],
                ["delivered", `Đã trả ảnh (${deliveredCount})`, false],
                ["portfolio", `Portfolio (${portfolioCount})`, false],
              ] as [FilterStatus, string, boolean][]
            ).map(([key, label, highlight]) => {
              const active = statusFilter === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setStatusFilter(key)}
                  className={`shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    highlight && !active ? "text-amber-400 font-semibold" : ""
                  }`}
                  style={{
                    backgroundColor: active
                      ? key === "retouching"
                        ? "#f59e0b"
                        : "var(--bg-pill-active)"
                      : "transparent",
                    color: active
                      ? key === "retouching"
                        ? "#0b0b0d"
                        : "var(--text-primary)"
                      : highlight
                        ? undefined
                        : "var(--text-secondary)",
                  }}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {selectedMonthKey && (
            <button
              type="button"
              onClick={() => setSelectedMonthKey(null)}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-red-500/45 bg-red-500/15 px-3.5 text-xs font-semibold text-red-300 transition-colors hover:bg-red-500/25 sm:order-3 cursor-pointer"
            >
              <span>
                Tháng {Number(selectedMonthKey.slice(5, 7))}/
                {selectedMonthKey.slice(0, 4)}
              </span>
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Monthly Show Statistics Panel (Interactive Click-to-Filter Bar Chart) */}
        {albums.length > 0 && (
          <section
            className="mt-5 rounded-2xl border p-4 sm:p-5"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#e53935]/15 text-[#ef4444]">
                    <BarChart3 className="h-4 w-4" />
                  </span>
                  <h2 className="text-sm font-bold tracking-tight">
                    Thống kê show theo tháng
                  </h2>
                </div>

                {/* Concise real-world summary numbers */}
                <div
                  className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs"
                  style={{ color: "var(--text-secondary)" }}
                >
                  <span>
                    Tháng {currentMonthNum}:{" "}
                    <strong style={{ color: "var(--text-primary)" }}>
                      {monthlyStats.thisMonthCount} show
                    </strong>
                    {monthlyStats.prevMonthCount > 0 && (
                      <span className="ml-1 opacity-65">
                        (T{currentMonthNum === 1 ? 12 : currentMonthNum - 1}:{" "}
                        {monthlyStats.prevMonthCount})
                      </span>
                    )}
                  </span>
                  <span className="opacity-35">•</span>
                  <span>
                    Năm {selectedYear}:{" "}
                    <strong style={{ color: "var(--text-primary)" }}>
                      {monthlyStats.totalYear} show
                    </strong>
                  </span>
                  {monthlyStats.peak && monthlyStats.peak.count > 0 && (
                    <>
                      <span className="hidden sm:inline opacity-35">•</span>
                      <span className="hidden sm:inline">
                        Cao điểm:{" "}
                        <strong className="text-amber-400">
                          Tháng {monthlyStats.peak.month} (
                          {monthlyStats.peak.count} show)
                        </strong>
                      </span>
                    </>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 ml-auto">
                {/* Year Switcher */}
                <div
                  className="inline-flex h-8 items-center rounded-full border px-1"
                  style={{
                    backgroundColor: "var(--bg-surface-2)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedYear((y) => y - 1);
                      setSelectedMonthKey(null);
                    }}
                    className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-white/10 transition-colors cursor-pointer"
                    title="Năm trước"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <span className="px-2 text-xs font-bold tabular-nums">
                    {selectedYear}
                  </span>
                  <button
                    type="button"
                    disabled={
                      selectedYear >=
                      Math.max(currentYearNum, ...availableYears)
                    }
                    onClick={() => {
                      setSelectedYear((y) => y + 1);
                      setSelectedMonthKey(null);
                    }}
                    className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-white/10 transition-colors disabled:opacity-30 cursor-pointer"
                    title="Năm sau"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setStatsExpanded((v) => !v)}
                  className="inline-flex h-8 items-center gap-1 rounded-full border px-2.5 text-[11px] font-medium transition-colors hover:bg-white/10 cursor-pointer"
                  style={{
                    backgroundColor: "var(--bg-surface-2)",
                    borderColor: "var(--border-subtle)",
                    color: "var(--text-secondary)",
                  }}
                >
                  {statsExpanded ? (
                    <>
                      <ChevronUp className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Thu gọn</span>
                    </>
                  ) : (
                    <>
                      <ChevronDown className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Mở biểu đồ</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {statsExpanded && (
              <div className="mt-4">
                <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5 sm:gap-2.5 items-end pt-2">
                  {monthlyStats.months.map((m) => {
                    const isSelected = selectedMonthKey === m.key;
                    const isCurrentMonth =
                      selectedYear === currentYearNum &&
                      m.month === currentMonthNum;
                    const heightPct =
                      m.count > 0
                        ? Math.max(
                            18,
                            Math.round((m.count / monthlyStats.maxCount) * 100)
                          )
                        : 8;

                    return (
                      <button
                        key={m.key}
                        type="button"
                        onClick={() =>
                          setSelectedMonthKey((prev) =>
                            prev === m.key ? null : m.key
                          )
                        }
                        title={`Tháng ${m.month}/${selectedYear}: ${m.count} show${
                          m.delivered > 0 ? ` (${m.delivered} đã trả)` : ""
                        }${m.retouching > 0 ? ` • ${m.retouching} cần retouch` : ""}`}
                        className={`group flex flex-col items-center rounded-xl px-1 py-2 transition-colors cursor-pointer ${
                          isSelected
                            ? "bg-[#e53935]/15 ring-1 ring-[#e53935]/60"
                            : "hover:bg-white/5"
                        }`}
                      >
                        {/* Show Count */}
                        <span
                          className={`mb-1.5 text-[11px] font-bold tabular-nums ${
                            m.count === 0
                              ? "opacity-25"
                              : isSelected
                                ? "text-[#ff6b6b]"
                                : ""
                          }`}
                          style={
                            m.count > 0 && !isSelected
                              ? { color: "var(--text-primary)" }
                              : undefined
                          }
                        >
                          {m.count}
                        </span>

                        {/* Bar Track */}
                        <div className="flex h-16 sm:h-20 w-full max-w-[28px] items-end justify-center rounded-lg bg-white/[0.04] p-0.5">
                          <div
                            className={`w-full rounded-md transition-all duration-300 ${
                              m.count === 0
                                ? "bg-white/10"
                                : isSelected
                                  ? "bg-[#e53935] shadow-md shadow-red-600/35"
                                  : isCurrentMonth
                                    ? "bg-gradient-to-t from-[#e53935] to-[#ff6b6b]"
                                    : "bg-gradient-to-t from-[#e53935]/65 to-[#ef4444]/90 group-hover:from-[#e53935] group-hover:to-[#ff6b6b]"
                            }`}
                            style={{ height: `${heightPct}%` }}
                          />
                        </div>

                        {/* Month Label */}
                        <span
                          className={`mt-1.5 text-[11px] font-semibold ${
                            isSelected
                              ? "text-[#ff6b6b]"
                              : isCurrentMonth
                                ? ""
                                : "opacity-55 group-hover:opacity-90"
                          }`}
                          style={
                            isCurrentMonth && !isSelected
                              ? { color: "var(--text-primary)" }
                              : undefined
                          }
                        >
                          {m.label}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div
                  className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px]"
                  style={{ color: "var(--text-muted)" }}
                >
                  <span>
                    Bấm vào cột bất kỳ để lọc danh sách show trong tháng đó (tự
                    nhận diện ngày chụp theo tên album hoặc mục Tuỳ chỉnh).
                  </span>
                  {selectedMonthKey && (
                    <button
                      type="button"
                      onClick={() => setSelectedMonthKey(null)}
                      className="font-semibold text-red-400 hover:underline cursor-pointer"
                    >
                      Hiện tất cả tháng
                    </button>
                  )}
                </div>
              </div>
            )}
          </section>
        )}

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
            {albums.length > 0 && selectedMonthKey && (
              <button
                type="button"
                onClick={() => setSelectedMonthKey(null)}
                className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-[#e53935] px-4 py-2 text-xs font-semibold text-white hover:bg-[#ef4444] cursor-pointer"
              >
                <span>Hiện tất cả tháng</span>
              </button>
            )}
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

                    {/* Top badges: Workflow status + Portfolio */}
                    <div className="absolute left-2.5 top-2.5 flex flex-wrap items-center gap-1.5">
                      {album.workflow_status === "retouching" && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-2.5 py-0.5 text-[11px] font-bold text-black shadow">
                          <Wand2 className="h-3 w-3" />
                          Cần retouch
                        </span>
                      )}
                      {album.workflow_status === "delivered" && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/95 px-2.5 py-0.5 text-[11px] font-semibold text-white shadow">
                          <CheckCircle2 className="h-3 w-3" />
                          Đã trả ảnh
                        </span>
                      )}
                      {album.is_public_portfolio === 1 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/90 px-2.5 py-0.5 text-[11px] font-semibold text-white shadow">
                          <Globe className="h-3 w-3" />
                          Portfolio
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
                        tim
                      </span>
                      {album.edited_count > 0 && (
                        <>
                          {" "}
                          •{" "}
                          <span className="font-semibold text-emerald-400">
                            {album.edited_count} đã chỉnh
                          </span>
                        </>
                      )}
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
