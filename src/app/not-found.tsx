import Link from "next/link";
import { Camera } from "lucide-react";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#e53935]/15 text-[#ef4444]">
        <Camera className="h-6 w-6" />
      </div>
      <h1 className="text-2xl font-extrabold">Không tìm thấy trang hoặc album</h1>
      <p className="mt-2 max-w-md text-sm" style={{ color: "var(--text-secondary)" }}>
        Đường dẫn album không tồn tại hoặc đã bị nhiếp ảnh gia xoá.
      </p>
      <Link
        href="/dashboard"
        className="mt-6 rounded-full bg-[#e53935] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#ef4444]"
      >
        Về trang quản lý
      </Link>
    </main>
  );
}
