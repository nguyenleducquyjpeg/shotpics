"use client";

import { useState } from "react";
import {
  KeyRound,
  Store,
  Lock,
  CheckCircle2,
  Trash2,
  ExternalLink,
  Loader2,
} from "lucide-react";
import type { AppSettings } from "@/lib/types";
import { TopNav } from "./TopNav";
import { ToastContainer, type ToastItem } from "./Toast";

export function SettingsClient({
  initialSettings,
}: {
  initialSettings: AppSettings;
}) {
  const [settings, setSettings] = useState<AppSettings>(initialSettings);
  const [studioName, setStudioName] = useState(initialSettings.studio_name);
  const [apiKey, setApiKey] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingStudio, setSavingStudio] = useState(false);
  const [savingKey, setSavingKey] = useState(false);
  const [savingPass, setSavingPass] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  function pushToast(type: ToastItem["type"], message: string) {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }

  async function saveStudio(e: React.FormEvent) {
    e.preventDefault();
    setSavingStudio(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studio_name: studioName }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSettings(data.settings);
      pushToast("success", "Đã lưu tên studio!");
    } catch (err) {
      pushToast(
        "error",
        err instanceof Error ? err.message : "Lưu thất bại."
      );
    } finally {
      setSavingStudio(false);
    }
  }

  async function saveApiKey(e: React.FormEvent) {
    e.preventDefault();
    if (!apiKey.trim()) return;
    setSavingKey(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ google_drive_api_key: apiKey.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSettings(data.settings);
      setApiKey("");
      pushToast("success", "Đã lưu Google Drive API Key!");
    } catch (err) {
      pushToast(
        "error",
        err instanceof Error ? err.message : "Không thể lưu API Key."
      );
    } finally {
      setSavingKey(false);
    }
  }

  async function clearApiKey() {
    setSavingKey(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clear_drive_api_key: true }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSettings(data.settings);
      pushToast("info", "Đã xoá Google Drive API Key (dùng chế độ công khai mặc định).");
    } catch {
      pushToast("error", "Không thể xoá API Key.");
    } finally {
      setSavingKey(false);
    }
  }

  async function savePassword(e: React.FormEvent) {
    e.preventDefault();
    setSavingPass(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSettings(data.settings);
      setCurrentPassword("");
      setNewPassword("");
      pushToast("success", "Đã đổi mật khẩu quản trị thành công!");
    } catch (err) {
      pushToast(
        "error",
        err instanceof Error ? err.message : "Đổi mật khẩu thất bại."
      );
    } finally {
      setSavingPass(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <TopNav studioName={settings.studio_name} />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-extrabold tracking-tight">Cài đặt</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--text-secondary)" }}>
          Tuỳ chỉnh thương hiệu, kết nối Google Drive API và bảo mật tài khoản.
        </p>

        <div className="mt-8 space-y-6">
          {/* Studio Name */}
          <section
            className="rounded-2xl border p-6"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <div className="flex items-center gap-2.5 mb-4">
              <Store className="h-5 w-5 text-[#ef4444]" />
              <h2 className="text-base font-bold">Tên thương hiệu / Studio</h2>
            </div>
            <form onSubmit={saveStudio} className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={studioName}
                onChange={(e) => setStudioName(e.target.value)}
                placeholder="VD: Minh Studio"
                className="flex-1 rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-red-500/70"
                style={{
                  backgroundColor: "var(--bg-surface-2)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--text-primary)",
                }}
              />
              <button
                type="submit"
                disabled={savingStudio}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#e53935] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#ef4444] disabled:opacity-60 cursor-pointer"
              >
                {savingStudio && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Lưu tên</span>
              </button>
            </form>
          </section>

          {/* Google Drive API Key */}
          <section
            className="rounded-2xl border p-6"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <div className="flex items-start justify-between gap-4 mb-3">
              <div className="flex items-center gap-2.5">
                <KeyRound className="h-5 w-5 text-[#ef4444]" />
                <div>
                  <h2 className="text-base font-bold">Google Drive API Key</h2>
                  <p className="text-xs mt-0.5" style={{ color: "var(--text-secondary)" }}>
                    Khuyên dùng cho album lớn trên 50 ảnh (hoàn toàn miễn phí từ Google Cloud)
                  </p>
                </div>
              </div>
              {settings.has_drive_api_key && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-400 shrink-0">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Đã cấu hình
                </span>
              )}
            </div>

            {settings.has_drive_api_key && (
              <div
                className="mb-4 flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs"
                style={{
                  backgroundColor: "var(--bg-surface-2)",
                  borderColor: "var(--border-subtle)",
                }}
              >
                <span className="font-mono">{settings.drive_api_key_preview}</span>
                <button
                  type="button"
                  onClick={clearApiKey}
                  disabled={savingKey}
                  className="inline-flex items-center gap-1 text-red-400 hover:text-red-300 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Xoá key</span>
                </button>
              </div>
            )}

            <form onSubmit={saveApiKey} className="flex flex-col sm:flex-row gap-3">
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="Dán AIzaSy... Google Drive API Key mới"
                className="flex-1 rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-red-500/70"
                style={{
                  backgroundColor: "var(--bg-surface-2)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--text-primary)",
                }}
              />
              <button
                type="submit"
                disabled={savingKey || !apiKey.trim()}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#e53935] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#ef4444] disabled:opacity-60 cursor-pointer"
              >
                {savingKey && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Lưu API Key</span>
              </button>
            </form>

            <div
              className="mt-4 rounded-xl border p-4 text-xs space-y-1.5 leading-relaxed"
              style={{
                backgroundColor: "var(--bg-surface-2)",
                borderColor: "var(--border-subtle)",
                color: "var(--text-secondary)",
              }}
            >
              <div className="font-semibold" style={{ color: "var(--text-primary)" }}>
                Cách lấy Google Drive API Key miễn phí (2 phút):
              </div>
              <ol className="list-decimal list-inside space-y-1">
                <li>
                  Truy cập{" "}
                  <a
                    href="https://console.cloud.google.com/apis/library/drive.googleapis.com"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-0.5 text-red-400 hover:underline"
                  >
                    Google Cloud Console <ExternalLink className="h-3 w-3" />
                  </a>{" "}
                  và bật <strong>Google Drive API</strong>.
                </li>
                <li>
                  Vào mục <strong>APIs &amp; Services → Credentials → Create Credentials → API Key</strong>.
                </li>
                <li>Copy mã key và dán vào ô trên để đồng bộ hàng nghìn ảnh siêu nhanh.</li>
              </ol>
            </div>
          </section>

          {/* Change Admin Password */}
          <section
            className="rounded-2xl border p-6"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <div className="flex items-center gap-2.5 mb-4">
              <Lock className="h-5 w-5 text-[#ef4444]" />
              <div>
                <h2 className="text-base font-bold">Đổi mật khẩu quản trị</h2>
                {settings.using_default_password && (
                  <p className="text-xs text-amber-400 mt-0.5">
                    Bạn đang dùng mật khẩu mặc định (admin123). Nên đổi mật khẩu khi đưa lên mạng.
                  </p>
                )}
              </div>
            </div>

            <form onSubmit={savePassword} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Mật khẩu hiện tại"
                  className="rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-red-500/70"
                  style={{
                    backgroundColor: "var(--bg-surface-2)",
                    borderColor: "var(--border-subtle)",
                    color: "var(--text-primary)",
                  }}
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Mật khẩu mới (tối thiểu 6 ký tự)"
                  className="rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-red-500/70"
                  style={{
                    backgroundColor: "var(--bg-surface-2)",
                    borderColor: "var(--border-subtle)",
                    color: "var(--text-primary)",
                  }}
                />
              </div>
              <button
                type="submit"
                disabled={savingPass}
                className="inline-flex items-center gap-2 rounded-xl border px-5 py-2.5 text-sm font-semibold hover:bg-white/10 disabled:opacity-60 cursor-pointer"
                style={{
                  borderColor: "var(--border-strong)",
                  color: "var(--text-primary)",
                }}
              >
                {savingPass && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Cập nhật mật khẩu</span>
              </button>
            </form>
          </section>
        </div>
      </main>

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}
