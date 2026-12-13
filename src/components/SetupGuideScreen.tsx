import { Camera, Database, KeyRound, Rocket } from "lucide-react";

export function SetupGuideScreen() {
  return (
    <div className="min-h-screen bg-[#09090b] text-[#f5f5f7] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-2xl rounded-3xl border border-white/10 bg-[#121216] p-6 sm:p-9 shadow-2xl">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e53935] text-white shadow-lg shadow-red-600/25">
            <Camera className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
              Hoàn tất thiết lập Database (2 phút)
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400">
              Web của bạn đã deploy thành công lên Vercel — chỉ cần nối Database Turso miễn phí là dùng được ngay!
            </p>
          </div>
        </div>

        <div className="mt-6 space-y-3.5 text-sm">
          <div className="rounded-2xl border border-white/10 bg-[#18181f] p-4">
            <div className="flex items-center gap-2 font-bold text-white">
              <Database className="h-4 w-4 text-emerald-400 shrink-0" />
              <span>Bước 1: Tạo Database miễn phí trên Turso</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
              Đăng nhập{" "}
              <a
                href="https://app.turso.tech"
                target="_blank"
                rel="noreferrer"
                className="text-red-400 underline"
              >
                app.turso.tech
              </a>{" "}
              → tạo 1 Database mới (chọn khu vực Singapore cho nhanh) → lấy{" "}
              <code className="rounded bg-black/50 px-1.5 py-0.5 text-zinc-200">
                Database URL (libsql://...)
              </code>{" "}
              và tạo{" "}
              <code className="rounded bg-black/50 px-1.5 py-0.5 text-zinc-200">
                Auth Token (Read &amp; Write)
              </code>
              .
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#18181f] p-4">
            <div className="flex items-center gap-2 font-bold text-white">
              <KeyRound className="h-4 w-4 text-amber-400 shrink-0" />
              <span>Bước 2: Thêm biến môi trường trong Vercel</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
              Vào <strong>Vercel Project → Settings → Environment Variables</strong> và thêm các biến sau:
            </p>
            <ul className="mt-2 space-y-1 text-xs font-mono text-zinc-300">
              <li>• TURSO_DATABASE_URL = libsql://...</li>
              <li>• TURSO_AUTH_TOKEN = eyJhbGci...</li>
              <li>• OWNER_SECRET_KEY = chuoi-bi-mat-cua-ban</li>
              <li>• SESSION_SECRET = chuoi-ngau-nhien-bat-ky</li>
            </ul>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#18181f] p-4">
            <div className="flex items-center gap-2 font-bold text-white">
              <Rocket className="h-4 w-4 text-sky-400 shrink-0" />
              <span>Bước 3: Redeploy &amp; mở trang quản lý</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
              Vào tab <strong>Deployments → Redeploy</strong> trên Vercel. Sau khi chạy xong, mở đường link{" "}
              <code className="rounded bg-black/50 px-1.5 py-0.5 text-emerald-300">
                https://ten-web-cua-ban.vercel.app/open/OWNER_SECRET_KEY
              </code>{" "}
              để vào trang quản lý Album &amp; Cài đặt tên Studio của riêng bạn.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
