"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { LayoutDashboard } from "lucide-react";

export function OwnerQuickSwitch() {
  const [isOwner, setIsOwner] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem("quystudio_owner") === "1") {
        setIsOwner(true);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  if (!isOwner) return null;

  return (
    <Link
      href="/dashboard"
      className="inline-flex items-center gap-1.5 rounded-full bg-[#e53935] px-3.5 py-1.5 text-xs font-semibold text-white shadow-md shadow-red-600/25 hover:bg-[#ef4444] transition-colors"
    >
      <LayoutDashboard className="h-3.5 w-3.5" />
      <span>Quản lý Album</span>
    </Link>
  );
}
