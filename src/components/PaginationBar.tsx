"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationBarProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (nextPage: number) => void;
  compact?: boolean;
}

function getPageTokens(
  current: number,
  total: number
): (number | "ellipsis-left" | "ellipsis-right")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  const tokens: (number | "ellipsis-left" | "ellipsis-right")[] = [1];

  if (current <= 3) {
    tokens.push(2, 3, 4, "ellipsis-right", total);
  } else if (current >= total - 2) {
    tokens.push("ellipsis-left", total - 3, total - 2, total - 1, total);
  } else {
    tokens.push(
      "ellipsis-left",
      current - 1,
      current,
      current + 1,
      "ellipsis-right",
      total
    );
  }

  return tokens;
}

export function PaginationBar({
  currentPage,
  totalPages,
  onPageChange,
  compact = false,
}: PaginationBarProps) {
  if (totalPages <= 1) return null;

  const tokens = getPageTokens(currentPage, totalPages);

  return (
    <nav
      aria-label="Phân trang"
      className={`flex flex-wrap items-center justify-center gap-1.5 ${
        compact ? "py-1" : "py-3"
      }`}
    >
      <button
        type="button"
        disabled={currentPage <= 1}
        onClick={() => onPageChange(currentPage - 1)}
        aria-label="Trang trước"
        className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full border transition-colors hover:bg-white/10 disabled:opacity-30 cursor-pointer disabled:cursor-default"
        style={{
          backgroundColor: "var(--bg-surface, #141418)",
          borderColor: "var(--border-subtle, rgba(255,255,255,0.14))",
        }}
      >
        <ChevronLeft className="h-4 w-4" />
      </button>

      {tokens.map((token) => {
        if (typeof token !== "number") {
          return (
            <span
              key={token}
              className="flex h-8 w-6 items-center justify-center text-xs select-none"
              style={{ color: "var(--text-muted, #71717a)" }}
            >
              …
            </span>
          );
        }

        const active = token === currentPage;
        return (
          <button
            key={token}
            type="button"
            onClick={() => onPageChange(token)}
            aria-current={active ? "page" : undefined}
            className={`flex h-8 min-w-8 sm:h-9 sm:min-w-9 items-center justify-center rounded-full px-2 text-xs font-semibold tabular-nums transition-all cursor-pointer ${
              active
                ? "bg-[#e53935] text-white shadow-md shadow-red-600/30"
                : "border hover:bg-white/10"
            }`}
            style={
              active
                ? undefined
                : {
                    backgroundColor: "var(--bg-surface, #141418)",
                    borderColor:
                      "var(--border-subtle, rgba(255,255,255,0.12))",
                    color: "var(--text-primary, #f5f5f7)",
                  }
            }
          >
            {token}
          </button>
        );
      })}

      <button
        type="button"
        disabled={currentPage >= totalPages}
        onClick={() => onPageChange(currentPage + 1)}
        aria-label="Trang sau"
        className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full border transition-colors hover:bg-white/10 disabled:opacity-30 cursor-pointer disabled:cursor-default"
        style={{
          backgroundColor: "var(--bg-surface, #141418)",
          borderColor: "var(--border-subtle, rgba(255,255,255,0.14))",
        }}
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </nav>
  );
}
