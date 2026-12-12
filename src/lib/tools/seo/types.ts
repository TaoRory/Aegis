/**
 * Hợp đồng `public-check-v1` giữa website và công cụ SEO của Aegis (SEO Workbench, chạy trên VPS).
 * Cổng `POST /api/public/check` của công cụ trả về đúng kiểu này; website không tin mù: xem `readToolResult`.
 */
export type SeoToolStatus = "ok" | "partial" | "unreadable";

export type SeoToolCheck = {
  id: string;
  /** false = không đo được lần này */
  ran: boolean;
  /** true = có lỗi */
  triggered: boolean;
  details: Record<string, unknown> | null;
};

export type SeoToolResult = {
  version: string;
  checkedAt: string;
  status: SeoToolStatus;
  reason: string | null;
  page: {
    requestedUrl: string;
    finalUrl: string;
    httpStatus: number;
    ms: number;
    bytes: number;
    title: string | null;
    metaDescription: string | null;
    h1: string[];
    jsShell: boolean;
  };
  links: { internalTotal: number; sampled: number };
  checks: SeoToolCheck[];
};

const str = (value: unknown, max = 600) => (typeof value === "string" ? value.slice(0, max) : "");
const num = (value: unknown) => (typeof value === "number" && Number.isFinite(value) ? value : 0);
const obj = (value: unknown): Record<string, unknown> => (value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {});

/** Đọc trả lời của công cụ thành kiểu chặt; trả null nếu không đúng hợp đồng (website sẽ báo "chưa kiểm tra được") */
export function readToolResult(raw: unknown): SeoToolResult | null {
  const data = obj(raw);
  if (typeof data.version !== "string" || !data.version.startsWith("public-check-v1")) return null;
  if (data.status !== "ok" && data.status !== "partial" && data.status !== "unreadable") return null;
  if (!Array.isArray(data.checks)) return null;
  const page = obj(data.page);
  const links = obj(data.links);
  const checks: SeoToolCheck[] = [];
  for (const item of data.checks.slice(0, 200)) {
    const check = obj(item);
    if (typeof check.id !== "string") continue;
    const ran = check.ran === true;
    checks.push({ id: check.id.slice(0, 60), ran, triggered: ran && check.triggered === true, details: check.details ? obj(check.details) : null });
  }
  return {
    version: data.version.slice(0, 40),
    checkedAt: str(data.checkedAt, 40),
    status: data.status,
    reason: typeof data.reason === "string" ? data.reason.slice(0, 40) : null,
    page: {
      requestedUrl: str(page.requestedUrl, 2000),
      finalUrl: str(page.finalUrl, 2000),
      httpStatus: num(page.httpStatus),
      ms: num(page.ms),
      bytes: num(page.bytes),
      title: typeof page.title === "string" ? page.title.slice(0, 300) : null,
      metaDescription: typeof page.metaDescription === "string" ? page.metaDescription.slice(0, 400) : null,
      h1: Array.isArray(page.h1) ? page.h1.filter((item): item is string => typeof item === "string").slice(0, 5).map((item) => item.slice(0, 200)) : [],
      jsShell: page.jsShell === true,
    },
    links: { internalTotal: num(links.internalTotal), sampled: num(links.sampled) },
    checks,
  };
}
