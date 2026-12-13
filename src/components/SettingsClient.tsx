"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  KeyRound,
  Store,
  CheckCircle2,
  Trash2,
  ExternalLink,
  Loader2,
  Globe,
  ShieldCheck,
  Copy,
  LogOut,
  Activity,
  RefreshCw,
} from "lucide-react";

interface UsageMetricItem {
  key: string;
  label: string;
  usedDisplay: string;
  limitDisplay: string;
  percentUsed: number;
}
import type { AppSettings } from "@/lib/types";
import { TopNav } from "./TopNav";
import { ToastContainer, type ToastItem } from "./Toast";

export function SettingsClient({
  initialSettings,
  ownerSecretKey,
}: {
  initialSettings: AppSettings;
  ownerSecretKey: string;
}) {
  const router = useRouter();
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
  const [vercelToken, setVercelToken] = useState("");
  const [savingStudio, setSavingStudio] = useState(false);
  const [savingKey, setSavingKey] = useState(false);
  const [savingVercelToken, setSavingVercelToken] = useState(false);
  const [usageMetrics, setUsageMetrics] = useState<UsageMetricItem[]>([]);
  const [usageLoading, setUsageLoading] = useState(false);
  const [usageError, setUsageError] = useState("");
  const [usageUpdatedAt, setUsageUpdatedAt] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const loadVercelUsage = useCallback(async () => {
    setUsageLoading(true);
    setUsageError("");
    try {
      const res = await fetch("/api/vercel-usage");
      const data = await res.json();
      if (!res.ok) {
        setUsageError(data.error || "Không thể tải thông số từ Vercel.");
        setUsageMetrics([]);
      } else if (data.configured) {
        setUsageMetrics(data.metrics || []);
        setUsageUpdatedAt(data.updatedAt || null);
      } else {
        setUsageMetrics([]);
      }
    } catch {
      setUsageError("Lỗi kết nối khi tải thông số Vercel.");
    } finally {
      setUsageLoading(false);
    }
  }, []);

  useEffect(() => {
    if (settings.has_vercel_token) {
      loadVercelUsage();
    }
  }, [settings.has_vercel_token, loadVercelUsage]);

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

  async function saveVercelToken(e: React.FormEvent) {
    e.preventDefault();
    if (!vercelToken.trim()) return;
    setSavingVercelToken(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vercel_api_token: vercelToken.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSettings(data.settings);
      setVercelToken("");
      pushToast("success", "Đã lưu Vercel Token! Đang tải thông số Usage...");
      await loadVercelUsage();
    } catch (err) {
      pushToast(
        "error",
        err instanceof Error ? err.message : "Không thể lưu Vercel Token."
      );
    } finally {
      setSavingVercelToken(false);
    }
  }

  async function clearVercelToken() {
    setSavingVercelToken(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clear_vercel_token: true }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSettings(data.settings);
      setUsageMetrics([]);
      setUsageError("");
      pushToast("info", "Đã xoá Vercel Token.");
    } catch {
      pushToast("error", "Không thể xoá Vercel Token.");
    } finally {
      setSavingVercelToken(false);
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
              Tuỳ chỉnh trang chủ Portfolio, thông tin liên hệ và Google Drive API.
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
          {/* Live Vercel System Usage Monitor */}
          <section
            className="rounded-2xl border p-6"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
              <div className="flex items-center gap-2.5">
                <Activity className="h-5 w-5 text-sky-400" />
                <div>
                  <h2 className="text-base font-bold">
                    Tài nguyên hệ thống (Vercel Usage — 30 ngày)
                  </h2>
                  <p
                    className="text-xs mt-0.5"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Theo dõi trực tiếp hạn mức gói miễn phí Vercel Hobby ngay tại đây
                  </p>
                </div>
              </div>

              {settings.has_vercel_token && (
                <button
                  type="button"
                  disabled={usageLoading}
                  onClick={loadVercelUsage}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium hover:bg-white/10 disabled:opacity-50 cursor-pointer"
                  style={{
                    backgroundColor: "var(--bg-surface-2)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${usageLoading ? "animate-spin" : ""}`}
                  />
                  <span>{usageLoading ? "Đang tải..." : "Làm mới"}</span>
                </button>
              )}
            </div>

            {settings.has_vercel_token && usageError && (
              <div className="mb-4 rounded-xl border border-red-500/35 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-400">
                {usageError}
              </div>
            )}

            {settings.has_vercel_token && usageMetrics.length > 0 && (
              <div className="mb-5 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {usageMetrics.map((m) => {
                    const barColor =
                      m.percentUsed >= 85
                        ? "bg-red-500"
                        : m.percentUsed >= 60
                          ? "bg-amber-400"
                          : "bg-sky-400";
                    return (
                      <div
                        key={m.key}
                        className="rounded-xl border p-3.5"
                        style={{
                          backgroundColor: "var(--bg-surface-2)",
                          borderColor: "var(--border-subtle)",
                        }}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold">{m.label}</span>
                          <span className="tabular-nums font-semibold">
                            <span>{m.usedDisplay}</span>
                            <span style={{ color: "var(--text-muted)" }}>
                              {" "}
                              / {m.limitDisplay}
                            </span>
                          </span>
                        </div>
                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                            style={{
                              width: `${Math.max(m.percentUsed, m.percentUsed > 0 ? 1.5 : 0)}%`,
                            }}
                          />
                        </div>
                        <div
                          className="mt-1.5 text-right text-[10px] tabular-nums"
                          style={{ color: "var(--text-muted)" }}
                        >
                          {m.percentUsed}% hạn mức tháng
                        </div>
                      </div>
                    );
                  })}
                </div>
                {usageUpdatedAt && (
                  <p
                    className="text-[11px]"
                    style={{ color: "var(--text-muted)" }}
                  >
                    Cập nhật lúc{" "}
                    {new Date(usageUpdatedAt).toLocaleTimeString("vi-VN")} (dữ
                    liệu 30 ngày gần nhất).
                  </p>
                )}
              </div>
            )}

            {settings.has_vercel_token && (
              <div
                className="mb-3 flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs"
                style={{
                  backgroundColor: "var(--bg-surface-2)",
                  borderColor: "var(--border-subtle)",
                }}
              >
                <span className="font-mono">
                  Token: {settings.vercel_token_preview}
                </span>
                <button
                  type="button"
                  onClick={clearVercelToken}
                  disabled={savingVercelToken}
                  className="inline-flex items-center gap-1 text-red-400 hover:text-red-300 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Xoá token</span>
                </button>
              </div>
            )}

            <form
              onSubmit={saveVercelToken}
              className="flex flex-col sm:flex-row gap-3"
            >
              <input
                type="password"
                value={vercelToken}
                onChange={(e) => setVercelToken(e.target.value)}
                placeholder={
                  settings.has_vercel_token
                    ? "Dán Vercel Token mới để thay thế..."
                    : "Dán Vercel Access Token (vcp_... hoặc chuỗi token)"
                }
                className="flex-1 rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-red-500/70"
                style={{
                  backgroundColor: "var(--bg-surface-2)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--text-primary)",
                }}
              />
              <button
                type="submit"
                disabled={savingVercelToken || !vercelToken.trim()}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#e53935] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#ef4444] disabled:opacity-60 cursor-pointer"
              >
                {savingVercelToken && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
                <span>Lưu &amp; kết nối</span>
              </button>
            </form>
            <p
              className="mt-2.5 text-[11px] leading-relaxed"
              style={{ color: "var(--text-muted)" }}
            >
              Tuỳ chọn: tạo miễn phí tại{" "}
              <a
                href="https://vercel.com/account/tokens"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-0.5 text-sky-400 hover:underline"
              >
                Vercel Account → Tokens <ExternalLink className="h-3 w-3" />
              </a>{" "}
              (chọn Scope là Team của bạn hoặc Full Account).
            </p>
          </section>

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
                    placeholder="VD: My Photo Studio"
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

          {/* Secret Auto-Unlock Link for Owner's Devices */}
          <section
            className="rounded-2xl border p-6"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <div className="flex items-center gap-2.5 mb-3">
              <ShieldCheck className="h-5 w-5 text-emerald-400" />
              <div>
                <h2 className="text-base font-bold">
                  Link bí mật mở khoá trên thiết bị mới
                </h2>
                <p
                  className="text-xs mt-0.5"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Khách vãng lai gõ /dashboard sẽ tự bị đẩy về trang chủ Portfolio. Chỉ cần mở link bí mật dưới đây 1 lần trên điện thoại hoặc máy tính mới là tự mở khoá 1 năm (không cần gõ mật khẩu).
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <code
                className="flex-1 min-w-[200px] truncate rounded-xl border px-3.5 py-2.5 text-xs font-mono"
                style={{
                  backgroundColor: "var(--bg-surface-2)",
                  borderColor: "var(--border-subtle)",
                }}
              >
                /open/{ownerSecretKey}
              </code>
              <button
                type="button"
                onClick={async () => {
                  const fullUrl = `${window.location.origin}/open/${ownerSecretKey}`;
                  try {
                    await navigator.clipboard.writeText(fullUrl);
                    pushToast(
                      "success",
                      "Đã copy link bí mật! Đừng chia sẻ link này cho khách nhé."
                    );
                  } catch {
                    pushToast("error", "Không thể copy tự động.");
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#e53935] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#ef4444] cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>Copy link bí mật</span>
              </button>
              <button
                type="button"
                onClick={async () => {
                  await fetch("/api/auth/logout", { method: "POST" });
                  router.push("/");
                  router.refresh();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border px-4 py-2.5 text-xs font-medium hover:border-red-500/40 hover:text-red-400 cursor-pointer"
                style={{
                  backgroundColor: "var(--bg-surface-2)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--text-secondary)",
                }}
                title="Dùng nếu bạn mở link bí mật trên máy tính mượn và muốn khoá lại"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Khoá máy này</span>
              </button>
            </div>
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
