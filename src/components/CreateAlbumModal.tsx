"use client";

import { useState } from "react";
import {
  X,
  HardDrive,
  Loader2,
  AlertCircle,
  CheckCircle2,
  FolderOpen,
} from "lucide-react";
import type { AlbumWithStats } from "@/lib/types";
import { parseShootDateFromTitle } from "@/lib/client-utils";

interface CreateAlbumModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (album: AlbumWithStats, warning?: string) => void;
}

export function CreateAlbumModal({
  open,
  onClose,
  onCreated,
}: CreateAlbumModalProps) {
  const [title, setTitle] = useState("");
  const [clientName, setClientName] = useState("");
  const [driveUrl, setDriveUrl] = useState("");
  const [maxSelections, setMaxSelections] = useState("");
  const [shootDate, setShootDate] = useState("");
  const [shootDateTouched, setShootDateTouched] = useState(false);
  const [expiresAt, setExpiresAt] = useState("");
  const [isPublicPortfolio, setIsPublicPortfolio] = useState(false);
  const [allowDownload, setAllowDownload] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/albums", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "google_drive",
          title,
          client_name: clientName,
          drive_folder_url: driveUrl,
          max_selections: maxSelections.trim() ? Number(maxSelections) : null,
          shoot_date: shootDate || null,
          expires_at: expiresAt || null,
          is_public_portfolio: isPublicPortfolio,
          allow_download: allowDownload,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Không thể tạo album.");
        setLoading(false);
        return;
      }

      setTitle("");
      setClientName("");
      setDriveUrl("");
      setMaxSelections("");
      setShootDate("");
      setShootDateTouched(false);
      setExpiresAt("");
      setIsPublicPortfolio(false);
      setAllowDownload(true);
      setLoading(false);
      onCreated(data.album, data.sync?.warning);
      onClose();
    } catch {
      setError("Lỗi kết nối máy chủ khi đồng bộ Google Drive.");
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) onClose();
      }}
    >
      <div
        className="w-full max-w-lg rounded-2xl border shadow-2xl overflow-hidden"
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
              <FolderOpen className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-base font-bold">Tạo album từ Google Drive</h2>
              <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                Đồng bộ ảnh trực tiếp từ thư mục Drive, không tốn dung lượng server
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/10 transition-colors cursor-pointer"
            style={{ color: "var(--text-secondary)" }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold">
              Tên album <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => {
                const nextTitle = e.target.value;
                setTitle(nextTitle);
                if (!shootDateTouched) {
                  const parsed = parseShootDateFromTitle(nextTitle);
                  if (parsed) setShootDate(parsed);
                }
              }}
              placeholder="VD: TN 26.09.2026 hoặc Pre IUH 20.11.2026"
              className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-red-500/70"
              style={{
                backgroundColor: "var(--bg-surface-2)",
                borderColor: "var(--border-subtle)",
                color: "var(--text-primary)",
              }}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold">
              Link thư mục Google Drive <span className="text-red-400">*</span>
            </label>
            <div className="relative">
              <HardDrive
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2"
                style={{ color: "var(--text-muted)" }}
              />
              <input
                type="text"
                required
                value={driveUrl}
                onChange={(e) => setDriveUrl(e.target.value)}
                placeholder="https://drive.google.com/drive/folders/..."
                className="w-full rounded-xl border py-2.5 pl-10 pr-3.5 text-sm outline-none focus:border-red-500/70"
                style={{
                  backgroundColor: "var(--bg-surface-2)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--text-primary)",
                }}
              />
            </div>
            <p
              className="mt-1.5 flex items-start gap-1.5 text-[11px] leading-relaxed"
              style={{ color: "var(--text-muted)" }}
            >
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
              <span>
                Đảm bảo thư mục Google Drive đã bật chia sẻ{" "}
                <strong style={{ color: "var(--text-secondary)" }}>
                  &ldquo;Bất kỳ ai có đường liên kết&rdquo; (Người xem)
                </strong>
                .
              </span>
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold">
                Tên khách hàng{" "}
                <span className="font-normal opacity-60">(tuỳ chọn)</span>
              </label>
              <input
                type="text"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="VD: Nguyễn Minh Anh"
                className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-red-500/70"
                style={{
                  backgroundColor: "var(--bg-surface-2)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--text-primary)",
                }}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold">
                Giới hạn số ảnh chọn{" "}
                <span className="font-normal opacity-60">(để trống = không giới hạn)</span>
              </label>
              <input
                type="number"
                min={1}
                max={10000}
                value={maxSelections}
                onChange={(e) => setMaxSelections(e.target.value)}
                placeholder="VD: 30"
                className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-red-500/70"
                style={{
                  backgroundColor: "var(--bg-surface-2)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--text-primary)",
                }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold">
                Ngày chụp{" "}
                <span className="font-normal opacity-60">(tự điền theo tên)</span>
              </label>
              <input
                type="date"
                value={shootDate}
                onChange={(e) => {
                  setShootDate(e.target.value);
                  setShootDateTouched(true);
                }}
                className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-red-500/70"
                style={{
                  backgroundColor: "var(--bg-surface-2)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--text-primary)",
                }}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold">
                Ngày hết hạn{" "}
                <span className="font-normal opacity-60">(tuỳ chọn)</span>
              </label>
              <input
                type="date"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-red-500/70"
                style={{
                  backgroundColor: "var(--bg-surface-2)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--text-primary)",
                }}
              />
            </div>
          </div>

          <label
            className="flex items-start gap-2.5 rounded-xl border p-3 cursor-pointer select-none"
            style={{
              backgroundColor: "var(--bg-surface-2)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <input
              type="checkbox"
              checked={allowDownload}
              onChange={(e) => setAllowDownload(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#e53935] cursor-pointer"
            />
            <div className="text-xs leading-relaxed">
              <div className="font-semibold">
                Cho phép khách tải ảnh gốc xuống
              </div>
              <div style={{ color: "var(--text-muted)" }}>
                Hiện nút tải ảnh trực tiếp từ Google Drive trên từng tấm ảnh và trong chế độ xem phóng to.
              </div>
            </div>
          </label>

          <label
            className="flex items-start gap-2.5 rounded-xl border p-3 cursor-pointer select-none"
            style={{
              backgroundColor: "var(--bg-surface-2)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <input
              type="checkbox"
              checked={isPublicPortfolio}
              onChange={(e) => setIsPublicPortfolio(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#e53935] cursor-pointer"
            />
            <div className="text-xs leading-relaxed">
              <div className="font-semibold">
                Hiển thị trên trang chủ Portfolio công khai
              </div>
              <div style={{ color: "var(--text-muted)" }}>
                Khách ghé trang chủ sẽ thấy bộ ảnh này ở chế độ chỉ xem (không thấy/sửa được ảnh đã thả tim).
              </div>
            </div>
          </label>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-red-500/35 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-400 leading-relaxed">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div
            className="flex items-center justify-end gap-2.5 border-t pt-4"
            style={{ borderColor: "var(--border-subtle)" }}
          >
            <button
              type="button"
              disabled={loading}
              onClick={onClose}
              className="rounded-full border px-4 py-2 text-sm font-medium transition-colors hover:bg-white/5 cursor-pointer"
              style={{
                borderColor: "var(--border-subtle)",
                color: "var(--text-secondary)",
              }}
            >
              Huỷ
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-full bg-[#e53935] px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-red-600/25 transition-all hover:bg-[#ef4444] disabled:opacity-60 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Đang đồng bộ Drive...</span>
                </>
              ) : (
                <span>Tạo & đồng bộ ảnh</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
