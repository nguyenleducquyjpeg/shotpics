"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, Lock, ArrowRight, Sparkles } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [studioName, setStudioName] = useState("Shotpics");
  const [usingDefault, setUsingDefault] = useState(false);

  useEffect(() => {
    fetch("/api/auth/login")
      .then((r) => r.json())
      .then((data) => {
        if (data.authenticated) {
          router.replace("/dashboard");
          return;
        }
        if (data.studio_name) setStudioName(data.studio_name);
        setUsingDefault(Boolean(data.using_default_password));
      })
      .catch(() => {});
  }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Đăng nhập thất bại.");
        setLoading(false);
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Không thể kết nối máy chủ.");
      setLoading(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-12">
      {/* Subtle radial glow */}
      <div
        className="pointer-events-none absolute -top-40 left-1/2 h-[420px] w-[620px] -translate-x-1/2 rounded-full opacity-20 blur-[120px]"
        style={{ background: "radial-gradient(circle, #e53935 0%, transparent 70%)" }}
      />

      <div
        className="relative w-full max-w-md rounded-2xl border p-8 shadow-2xl"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-subtle)",
        }}
      >
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#e53935] text-white shadow-lg shadow-red-600/30">
            <Camera className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight">{studioName}</h1>
          <p className="mt-1.5 text-sm" style={{ color: "var(--text-secondary)" }}>
            Đăng nhập trang quản lý album cho nhiếp ảnh gia
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="admin-password"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider"
              style={{ color: "var(--text-secondary)" }}
            >
              Mật khẩu quản trị
            </label>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2"
                style={{ color: "var(--text-muted)" }}
              />
              <input
                id="admin-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu..."
                autoFocus
                required
                className="w-full rounded-xl border py-3 pl-10 pr-4 text-sm outline-none transition-colors focus:border-red-500/70"
                style={{
                  backgroundColor: "var(--bg-surface-2)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--text-primary)",
                }}
              />
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-red-500/35 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-400">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#e53935] px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-red-600/25 transition-all hover:bg-[#ef4444] disabled:opacity-60 cursor-pointer"
          >
            <span>{loading ? "Đang đăng nhập..." : "Vào bảng điều khiển"}</span>
            <ArrowRight className="h-4 w-4" />
          </button>

          <p
            className="text-center text-[11px]"
            style={{ color: "var(--text-muted)" }}
          >
            Trình duyệt sẽ tự động ghi nhớ đăng nhập trong 1 năm trên thiết bị này.
          </p>
        </form>

        {usingDefault && (
          <div
            className="mt-6 rounded-xl border p-3.5 text-xs leading-relaxed"
            style={{
              backgroundColor: "var(--bg-surface-2)",
              borderColor: "var(--border-subtle)",
              color: "var(--text-secondary)",
            }}
          >
            <div className="flex items-center gap-1.5 font-semibold text-amber-400 mb-1">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Lần đầu đăng nhập</span>
            </div>
            Mật khẩu mặc định là{" "}
            <button
              type="button"
              onClick={() => setPassword("admin123")}
              className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-white hover:bg-white/20 cursor-pointer"
            >
              admin123
            </button>{" "}
            (bấm để điền nhanh). Bạn có thể đổi mật khẩu trong mục{" "}
            <strong>Cài đặt</strong>.
          </div>
        )}
      </div>
    </main>
  );
}
