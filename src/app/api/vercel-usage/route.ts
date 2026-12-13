import { NextResponse } from "next/server";
import { getVercelApiToken, isAdminAuthenticated } from "@/lib/db";

interface UsageMetricItem {
  key: string;
  label: string;
  usedDisplay: string;
  limitDisplay: string;
  percentUsed: number;
}

interface FocusChargeRecord {
  SkuId?: string;
  ServiceName?: string;
  ChargeDescription?: string;
  ConsumedQuantity?: string | number;
  ConsumedUnit?: string;
  PricingQuantity?: string | number;
  PricingUnit?: string;
}

const HOBBY_LIMITS: Record<
  string,
  { label: string; limit: number; kind: "gb" | "hours" | "count" | "gb_hrs" }
> = {
  "fast-origin-transfer": {
    label: "Fast Origin Transfer",
    limit: 10,
    kind: "gb",
  },
  "active-cpu": {
    label: "Fluid Active CPU",
    limit: 4,
    kind: "hours",
  },
  "fast-data-transfer": {
    label: "Fast Data Transfer",
    limit: 100,
    kind: "gb",
  },
  "cdn-requests": {
    label: "CDN Requests",
    limit: 1_000_000,
    kind: "count",
  },
  "provisioned-memory": {
    label: "Fluid Provisioned Memory",
    limit: 360,
    kind: "gb_hrs",
  },
  "function-invocations": {
    label: "Function Invocations",
    limit: 1_000_000,
    kind: "count",
  },
};

function normalizeSkuKey(record: FocusChargeRecord): string | null {
  const raw = `${record.SkuId || ""} ${record.ServiceName || ""} ${
    record.ChargeDescription || ""
  }`.toLowerCase();

  if (raw.includes("fast-origin-transfer") || raw.includes("fast origin transfer"))
    return "fast-origin-transfer";
  if (raw.includes("active-cpu") || raw.includes("active cpu") || raw.includes("fluid cpu"))
    return "active-cpu";
  if (raw.includes("fast-data-transfer") || raw.includes("fast data transfer"))
    return "fast-data-transfer";
  if (
    raw.includes("cdn-request") ||
    raw.includes("edge-request") ||
    raw.includes("edge request") ||
    raw.includes("cdn request")
  )
    return "cdn-requests";
  if (raw.includes("provisioned-memory") || raw.includes("provisioned memory"))
    return "provisioned-memory";
  if (
    raw.includes("function-invocation") ||
    raw.includes("function invocation") ||
    raw.includes("serverless function invocation")
  )
    return "function-invocations";
  return null;
}

function normalizeQuantity(
  rawQty: number,
  unit: string,
  kind: "gb" | "hours" | "count" | "gb_hrs"
): number {
  const u = unit.toLowerCase();
  if (kind === "gb") {
    if (u.includes("byte") && !u.includes("giga") && !u.includes("mega") && !u.includes("kilo")) {
      return rawQty / (1024 * 1024 * 1024);
    }
    if (u.includes("mega") || u === "mb") return rawQty / 1024;
    if (u.includes("kilo") || u === "kb") return rawQty / (1024 * 1024);
    return rawQty;
  }
  if (kind === "hours") {
    if (u.includes("milli") || u === "ms") return rawQty / 3_600_000;
    if (u.includes("sec") || u === "s") return rawQty / 3600;
    if (u.includes("min")) return rawQty / 60;
    return rawQty;
  }
  if (kind === "gb_hrs") {
    if (u.includes("sec")) return rawQty / 3600;
    return rawQty;
  }
  if (kind === "count") {
    if (u.includes("million")) return rawQty * 1_000_000;
    if (u.includes("thousand") || u === "1k") return rawQty * 1000;
    return rawQty;
  }
  return rawQty;
}

function formatMetricDisplay(
  value: number,
  kind: "gb" | "hours" | "count" | "gb_hrs"
): string {
  if (kind === "gb") {
    if (value < 1) return `${(value * 1024).toFixed(1)} MB`;
    return `${value.toFixed(2)} GB`;
  }
  if (kind === "hours") {
    const totalSec = Math.round(value * 3600);
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    if (hrs > 0) return `${hrs}h ${mins}m`;
    if (mins > 0) return `${mins}m ${secs}s`;
    return `${secs}s`;
  }
  if (kind === "gb_hrs") {
    return `${value.toFixed(2)} GB-Hrs`;
  }
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return String(Math.round(value));
}

function formatLimitDisplay(
  limit: number,
  kind: "gb" | "hours" | "count" | "gb_hrs"
): string {
  if (kind === "gb") return `${limit} GB`;
  if (kind === "hours") return `${limit}h`;
  if (kind === "gb_hrs") return `${limit} GB-Hrs`;
  if (limit >= 1_000_000) return `${limit / 1_000_000}M`;
  return limit.toLocaleString("vi-VN");
}

async function resolveTeamId(token: string): Promise<string | null> {
  const fromEnv = process.env.VERCEL_TEAM_ID?.trim();
  if (fromEnv) return fromEnv;

  const res = await fetch("https://api.vercel.com/v2/teams?limit=10", {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!res.ok) return null;
  const data = (await res.json()) as {
    teams?: { id: string; slug?: string; name?: string }[];
  };
  const teams = data.teams || [];
  const preferredSlug = process.env.VERCEL_TEAM_SLUG?.trim();
  const preferred =
    (preferredSlug ? teams.find((t) => t.slug === preferredSlug) : null) ||
    teams[0] ||
    null;
  return preferred ? preferred.id : null;
}

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  }

  const token = await getVercelApiToken();
  if (!token) {
    return NextResponse.json({ configured: false, metrics: [] });
  }

  try {
    const teamId = await resolveTeamId(token);
    const now = new Date();
    const from = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const params = new URLSearchParams({
      from: from.toISOString(),
      to: now.toISOString(),
    });
    if (teamId) params.set("teamId", teamId);

    const res = await fetch(
      `https://api.vercel.com/v1/billing/charges?${params.toString()}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/x-ndjson, application/json",
        },
        cache: "no-store",
      }
    );

    if (!res.ok) {
      if (res.status === 401 || res.status === 403) {
        return NextResponse.json(
          {
            configured: true,
            error:
              "Token Vercel không hợp lệ hoặc thiếu quyền đọc Usage. Hãy tạo lại Token với Scope = Team của bạn hoặc Full Account.",
          },
          { status: 400 }
        );
      }
      return NextResponse.json(
        {
          configured: true,
          error: `Vercel API trả về lỗi (${res.status}). Vui lòng thử lại sau.`,
        },
        { status: 400 }
      );
    }

    const rawText = await res.text();
    const totals: Record<string, number> = {};
    for (const key of Object.keys(HOBBY_LIMITS)) {
      totals[key] = 0;
    }

    const lines = rawText.split(/\r?\n/).filter((l) => l.trim().length > 0);
    for (const line of lines) {
      try {
        const record = JSON.parse(line) as FocusChargeRecord;
        const key = normalizeSkuKey(record);
        if (!key) continue;
        const def = HOBBY_LIMITS[key];
        const qty = Number(
          record.ConsumedQuantity ?? record.PricingQuantity ?? 0
        );
        if (!Number.isFinite(qty) || qty <= 0) continue;
        const unit = String(record.ConsumedUnit || record.PricingUnit || "");
        totals[key] += normalizeQuantity(qty, unit, def.kind);
      } catch {
        // skip malformed line
      }
    }

    const metrics: UsageMetricItem[] = Object.entries(HOBBY_LIMITS).map(
      ([key, def]) => {
        const used = totals[key] || 0;
        const percentUsed = Math.min(100, (used / def.limit) * 100);
        return {
          key,
          label: def.label,
          usedDisplay: formatMetricDisplay(used, def.kind),
          limitDisplay: formatLimitDisplay(def.limit, def.kind),
          percentUsed: Number(percentUsed.toFixed(2)),
        };
      }
    );

    return NextResponse.json({
      configured: true,
      periodDays: 30,
      updatedAt: now.toISOString(),
      metrics,
    });
  } catch {
    return NextResponse.json(
      {
        configured: true,
        error: "Không thể kết nối tới Vercel API lúc này.",
      },
      { status: 500 }
    );
  }
}
