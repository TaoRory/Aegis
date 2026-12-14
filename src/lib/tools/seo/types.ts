/**
 * Hợp đồng giữa website và công cụ SEO của Aegis (SEO Workbench, chạy trên VPS), cổng `POST /api/public/check`.
 * - `public-check-v1`: kết quả theo từng phép kiểm.
 * - `public-check-v2`: thêm nhóm và mức của từng phép kiểm, điểm do bộ chấm nội bộ của công cụ tính (`score`), và số đo PageSpeed (`psi`).
 * Website đọc được cả hai bản; website không tin mù: xem `readToolResult`.
 */
export type SeoToolStatus = "ok" | "partial" | "unreadable";
export type SeoToolSeverity = "error" | "warning" | "notice";

/** Một lượt đo PageSpeed Insights (bản 2). null ở trường nào = không có số đo đó */
export type SeoPsi = { perfScore: number | null; lcpMs: number | null; inpMs: number | null; cls: number | null; fieldData: boolean };

/** Điểm do bộ chấm nội bộ của công cụ tính trên các phép kiểm của cổng (bản 2) */
export type SeoToolScore = {
  total: number | null;
  /** 0..100 */
  coverage: number;
  groups: { id: string; weight: number; score: number | null; checksRun: number; checksTotal: number; blocker: boolean }[];
  blockers: string[];
};

export type SeoToolCheck = {
  id: string;
  /** false = không đo được lần này */
  ran: boolean;
  /** true = có lỗi */
  triggered: boolean;
  details: Record<string, unknown> | null;
  /** Bản 2: nhóm, mức, lỗi chặn và tỷ lệ theo cách chấm của công cụ; bản 1 không có (website dùng bảng của mình) */
  group?: string;
  severity?: SeoToolSeverity;
  blocker?: boolean;
  ratio?: number;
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
  /** Bản 2; null ở bản 1 */
  score: SeoToolScore | null;
  /** Bản 2; null khi công cụ không đo tốc độ */
  psi: { mobile: SeoPsi | null; desktop: SeoPsi | null } | null;
};

const str = (value: unknown, max = 600) => (typeof value === "string" ? value.slice(0, max) : "");
const num = (value: unknown) => (typeof value === "number" && Number.isFinite(value) ? value : 0);
const obj = (value: unknown): Record<string, unknown> => (value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {});

const numOrNull = (value: unknown, min: number, max: number) => (typeof value === "number" && Number.isFinite(value) && value >= min && value <= max ? value : null);
const SEVERITIES: readonly SeoToolSeverity[] = ["error", "warning", "notice"];

function readPsi(raw: unknown): SeoPsi | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const run = obj(raw);
  const psi: SeoPsi = {
    perfScore: numOrNull(run.perfScore, 0, 100),
    lcpMs: numOrNull(run.lcpMs, 0, 600_000),
    inpMs: numOrNull(run.inpMs, 0, 600_000),
    cls: numOrNull(run.cls, 0, 100),
    fieldData: run.fieldData === true,
  };
  return psi.perfScore === null && psi.lcpMs === null && psi.inpMs === null && psi.cls === null ? null : psi;
}

function readScore(raw: unknown): SeoToolScore | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const score = obj(raw);
  if (!Array.isArray(score.groups)) return null;
  const groups = score.groups.slice(0, 12).flatMap((item) => {
    const group = obj(item);
    if (typeof group.id !== "string") return [];
    return [{
      id: group.id.slice(0, 40),
      weight: numOrNull(group.weight, 0, 100) ?? 0,
      score: numOrNull(group.score, 0, 100),
      checksRun: numOrNull(group.checksRun, 0, 500) ?? 0,
      checksTotal: numOrNull(group.checksTotal, 0, 500) ?? 0,
      blocker: group.blocker === true,
    }];
  });
  return {
    total: numOrNull(score.total, 0, 100),
    coverage: numOrNull(score.coverage, 0, 100) ?? 0,
    groups,
    blockers: Array.isArray(score.blockers) ? score.blockers.filter((id): id is string => typeof id === "string").slice(0, 20).map((id) => id.slice(0, 60)) : [],
  };
}

/** Đọc trả lời của công cụ thành kiểu chặt; trả null nếu không đúng hợp đồng (website sẽ báo "chưa kiểm tra được") */
export function readToolResult(raw: unknown): SeoToolResult | null {
  const data = obj(raw);
  if (typeof data.version !== "string" || !/^public-check-v[12]\b/.test(data.version)) return null;
  const v2 = data.version.startsWith("public-check-v2");
  if (data.status !== "ok" && data.status !== "partial" && data.status !== "unreadable") return null;
  if (!Array.isArray(data.checks)) return null;
  const page = obj(data.page);
  const links = obj(data.links);
  const checks: SeoToolCheck[] = [];
  for (const raw of data.checks.slice(0, 200)) {
    const check = obj(raw);
    if (typeof check.id !== "string") continue;
    const ran = check.ran === true;
    const item: SeoToolCheck = { id: check.id.slice(0, 60), ran, triggered: ran && check.triggered === true, details: check.details ? obj(check.details) : null };
    if (v2) {
      if (typeof check.group === "string") item.group = check.group.slice(0, 40);
      if (SEVERITIES.includes(check.severity as SeoToolSeverity)) item.severity = check.severity as SeoToolSeverity;
      item.blocker = check.blocker === true;
      const ratio = numOrNull(check.ratio, 0, 1);
      if (ratio !== null) item.ratio = ratio;
    }
    checks.push(item);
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
    score: v2 ? readScore(data.score) : null,
    psi: v2 && data.psi && typeof data.psi === "object" ? { mobile: readPsi(obj(data.psi).mobile), desktop: readPsi(obj(data.psi).desktop) } : null,
  };
}
