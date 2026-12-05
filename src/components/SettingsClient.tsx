"use client";

import Link from "next/link";
import { useState } from "react";
import {
  KeyRound,
  Store,
  Lock,
  CheckCircle2,
  Trash2,
  ExternalLink,
  Loader2,
  Globe,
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
  const [studioTagline, setStudioTagline] = useState(
    initialSettings.studio_tagline
  );
  const [studioBio, setStudioBio] = useState(initialSettings.studio_bio);
  const [contactPhone, setContactPhone] = useState(
    initialSettings.contact_phone
  );
  const [contactZalo, setContactZalo] = useState(initialSettings.contact_zalo);
  const [contactFacebook, setContactFacebook] = useState(
    initialSettings.contact_facebook
  );
  const [contactInstagram, setContactInstagram] = useState(
    initialSettings.contact_instagram
  );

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
        body: JSON.stringify({
          studio_name: studioName,
          studio_tagline: studioTagline,
          studio_bio: studioBio,
          contact_phone: contactPhone,
          contact_zalo: contactZalo,
          contact_facebook: contactFacebook,
          contact_instagram: contactInstagram,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSettings(data.settings);
      pushToast("success", "Đã lưu thông tin Studio & trang chủ Portfolio!");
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
      pushToast(
        "info",
        "Đã xoá Google Drive API Key (dùng chế độ công khai mặc định)."
      );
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
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">Cài đặt</h1>
            <p
              className="mt-1 text-sm"
              style={{ color: "var(--text-secondary)" }}
            >
              Tuỳ chỉnh trang chủ Portfolio, thông tin liên hệ, Google Drive API và mật khẩu.
            </p>
          </div>
          <Link
            href="/"
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold hover:bg-white/5 transition-colors"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-strong)",
            }}
          >
            <Globe className="h-3.5 w-3.5 text-[#ef4444]" />
            <span>Xem trang chủ Portfolio</span>
          </Link>
        </div>

        <div className="mt-8 space-y-6">
          {/* Studio & Portfolio Profile */}
          <section
            className="rounded-2xl border p-6"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <div className="flex items-center gap-2.5 mb-5">
              <Store className="h-5 w-5 text-[#ef4444]" />
              <div>
                <h2 className="text-base font-bold">
                  Thông tin Studio &amp; Trang chủ Portfolio
                </h2>
                <p
                  className="text-xs mt-0.5"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Hiển thị công khai khi khách truy cập vào trang chủ của bạn
                </p>
              </div>
            </div>

            <form onSubmit={saveStudio} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold">
                    Tên thương hiệu / Studio
                  </label>
                  <input
                    type="text"
                    value={studioName}
                    onChange={(e) => setStudioName(e.target.value)}
                    placeholder="VD: Quy Studio"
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
                    Khẩu hiệu (Tagline)
                  </label>
                  <input
                    type="text"
                    value={studioTagline}
                    onChange={(e) => setStudioTagline(e.target.value)}
                    placeholder="VD: Lưu giữ khoảnh khắc tự nhiên & cảm xúc"
                    className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-red-500/70"
                    style={{
                      backgroundColor: "var(--bg-surface-2)",
                      borderColor: "var(--border-subtle)",
                      color: "var(--text-primary)",
                    }}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold">
                  Giới thiệu ngắn về Studio
                </label>
                <textarea
                  rows={3}
                  value={studioBio}
                  onChange={(e) => setStudioBio(e.target.value)}
                  placeholder="Chụp ảnh kỷ yếu, pre-wedding, chân dung, sự kiện..."
                  className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-red-500/70"
                  style={{
                    backgroundColor: "var(--bg-surface-2)",
                    borderColor: "var(--border-subtle)",
                    color: "var(--text-primary)",
                  }}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold">
                    Số điện thoại đặt lịch
                  </label>
                  <input
                    type="text"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="VD: 0901 234 567"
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
                    Zalo (Số ĐT hoặc link zalo.me)
                  </label>
                  <input
                    type="text"
                    value={contactZalo}
                    onChange={(e) => setContactZalo(e.target.value)}
                    placeholder="VD: 0901234567 hoặc https://zalo.me/..."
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
                    Link Facebook / Fanpage
                  </label>
                  <input
                    type="text"
                    value={contactFacebook}
                    onChange={(e) => setContactFacebook(e.target.value)}
                    placeholder="https://facebook.com/..."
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
                    Link Instagram
                  </label>
                  <input
                    type="text"
                    value={contactInstagram}
                    onChange={(e) => setContactInstagram(e.target.value)}
                    placeholder="https://instagram.com/..."
                    className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-red-500/70"
                    style={{
                      backgroundColor: "var(--bg-surface-2)",
                      borderColor: "var(--border-subtle)",
                      color: "var(--text-primary)",
                    }}
                  />
                </div>
              </div>

              <div className="pt-1">
                <button
                  type="submit"
                  disabled={savingStudio}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#e53935] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#ef4444] disabled:opacity-60 cursor-pointer"
                >
                  {savingStudio && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>Lưu thông tin Portfolio</span>
                </button>
              </div>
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
                  <p
                    className="text-xs mt-0.5"
                    style={{ color: "var(--text-secondary)" }}
                  >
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
                <span className="font-mono">
                  {settings.drive_api_key_preview}
                </span>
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
              <div
                className="font-semibold"
                style={{ color: "var(--text-primary)" }}
              >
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
                  Vào mục{" "}
                  <strong>
                    APIs &amp; Services → Credentials → Create Credentials → API Key
                  </strong>
                  .
                </li>
                <li>
                  Copy mã key và dán vào ô trên để đồng bộ hàng nghìn ảnh siêu nhanh.
                </li>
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
                <p
                  className="text-xs mt-0.5"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Trình duyệt của bạn tự ghi nhớ đăng nhập 1 năm — chỉ cần đăng nhập 1 lần duy nhất.
                </p>
                {settings.using_default_password && (
                  <p className="text-xs text-amber-400 mt-1">
                    Bạn đang dùng mật khẩu mặc định (admin123). Hãy đổi ngay để chỉ mình bạn quản lý được web.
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
