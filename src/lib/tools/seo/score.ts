import type { SeoPsi, SeoToolCheck, SeoToolResult, SeoToolStatus } from "./types";

/**
 * Lớp chuyển đổi kết quả: từ kết quả thô theo từng phép kiểm của công cụ SEO sang bản tóm tắt công khai của website.
 *
 * Cách chấm (seo-v2) là cách chấm của chính công cụ SEO của Aegis (`computeScores` trong src/lib/checks/engine.ts của công cụ),
 * theo quyết định của chủ dự án ngày 2026-12-13:
 * - bảy nhóm có trọng số: thu thập và lập chỉ mục 20, on-page 20, hiệu suất 15, nội dung 15, cấu trúc 10, uy tín 10, đo lường 10;
 * - mỗi phép kiểm có mức: lỗi (hệ số 3), cảnh báo (2), lưu ý (0, chỉ hiển thị);
 * - điểm nhóm = 100 × (1 − Σ hệ số × tỷ lệ dính lỗi ÷ Σ hệ số các phép kiểm đã chạy); nhóm có lỗi chặn tối đa 40, điểm tổng tối đa 60;
 * - điểm tổng = trung bình theo trọng số của các nhóm đã chấm; độ phủ = phần trọng số đã đo.
 * Cổng `public-check-v2` trả luôn điểm do công cụ tính (`result.score`): website dùng nguyên số đó. Với `public-check-v1`
 * (chưa có điểm), website tính lại bằng đúng công thức trên (`computeLocal`), dùng nhóm và mức của bảng `SEO_CHECKS` (chép từ registry).
 * Quy tắc riêng của website: độ phủ dưới 70% thì không hiện điểm tổng; trang không đọc được thì không chấm.
 * Thuần logic: kiểm thử được bằng kết quả mẫu, so với điểm tính tay.
 */
export const SEO_VERSION = "seo-v2";
export const SEO_MIN_COVERAGE = 0.7;

export const SEO_GROUP_IDS = ["crawl", "onpage", "performance", "content", "structure", "authority", "measurement"] as const;
export type SeoGroupId = (typeof SEO_GROUP_IDS)[number];
export const SEO_GROUP_WEIGHT: Record<SeoGroupId, number> = { crawl: 20, onpage: 20, performance: 15, content: 15, structure: 10, authority: 10, measurement: 10 };
const isGroupId = (id: unknown): id is SeoGroupId => typeof id === "string" && (SEO_GROUP_IDS as readonly string[]).includes(id);

export type SeoSeverity = "error" | "warning" | "notice";
export const SEO_SEVERITY_WEIGHT: Record<SeoSeverity, number> = { error: 3, warning: 2, notice: 0 };
/** Lỗi chặn: điểm nhóm tối đa 40, điểm tổng tối đa 60 */
const BLOCKER_GROUP_CAP = 40;
const BLOCKER_TOTAL_CAP = 60;

/** Mức hiển thị: lỗi chặn đứng riêng để xếp lên đầu */
export type SeoLevel = "blocker" | "error" | "warning" | "note";
const LEVEL_ORDER: Record<SeoLevel, number> = { blocker: 0, error: 1, warning: 2, note: 3 };

/** Khoảng đọc điểm, cùng ngưỡng với `scoreBand` của công cụ */
export type SeoBand = "good" | "warn" | "bad";
export const seoBand = (score: number): SeoBand => (score >= 85 ? "good" : score >= 65 ? "warn" : "bad");

type CheckMeta = {
  group: SeoGroupId;
  severity: SeoSeverity;
  blocker?: boolean;
  /** Khách có thể tự sửa mà không cần lập trình viên (dùng để xếp việc nên làm trước) */
  selfFix: boolean;
  /** Cần đọc được phần thân trang; trang dựng bằng JavaScript phía trình duyệt thì coi như chưa đo */
  body?: boolean;
};

/**
 * Các phép kiểm website nhận từ công cụ (51 mã của `public-check-v2`; bản 1 có 41 mã đầu). Nhóm, mức và lỗi chặn chép từ registry
 * của công cụ; hai mã cổng tự tính (`blocked_by_robots`, `canonical_other`) theo đặc tả v2. Mã lạ bị bỏ qua.
 */
export const SEO_CHECKS = {
  // Thu thập và lập chỉ mục
  http_4xx: { group: "crawl", severity: "error", selfFix: false },
  http_5xx: { group: "crawl", severity: "error", selfFix: false },
  blocked_by_robots: { group: "crawl", severity: "error", blocker: true, selfFix: false },
  robots_blocks_all: { group: "crawl", severity: "error", blocker: true, selfFix: false },
  home_noindex: { group: "crawl", severity: "error", blocker: true, selfFix: false },
  canonical_multiple: { group: "crawl", severity: "error", selfFix: false },
  canonical_other: { group: "crawl", severity: "warning", selfFix: false },
  canonical_missing: { group: "crawl", severity: "warning", selfFix: false },
  redirect_chain: { group: "crawl", severity: "warning", selfFix: false },
  robots_missing: { group: "crawl", severity: "warning", selfFix: false },
  sitemap_missing: { group: "crawl", severity: "warning", selfFix: false },
  noindex_page: { group: "crawl", severity: "notice", selfFix: false },
  redirect_302: { group: "crawl", severity: "notice", selfFix: false },
  sitemap_not_in_robots: { group: "crawl", severity: "notice", selfFix: false },
  ai_bots_blocked: { group: "crawl", severity: "notice", selfFix: false },
  // On-page
  title_missing: { group: "onpage", severity: "error", selfFix: true },
  h1_missing: { group: "onpage", severity: "error", selfFix: true, body: true },
  title_too_long: { group: "onpage", severity: "warning", selfFix: true },
  title_too_short: { group: "onpage", severity: "warning", selfFix: true },
  meta_desc_missing: { group: "onpage", severity: "warning", selfFix: true },
  h1_multiple: { group: "onpage", severity: "warning", selfFix: true, body: true },
  img_alt_missing: { group: "onpage", severity: "warning", selfFix: true, body: true },
  schema_invalid: { group: "onpage", severity: "warning", selfFix: false },
  lang_missing: { group: "onpage", severity: "warning", selfFix: false },
  hreflang_invalid: { group: "onpage", severity: "warning", selfFix: false },
  meta_desc_too_long: { group: "onpage", severity: "notice", selfFix: true },
  heading_skip: { group: "onpage", severity: "notice", selfFix: true, body: true },
  url_unfriendly: { group: "onpage", severity: "notice", selfFix: false },
  schema_missing: { group: "onpage", severity: "notice", selfFix: false },
  og_missing: { group: "onpage", severity: "notice", selfFix: false },
  // Hiệu suất và trải nghiệm
  https_missing: { group: "performance", severity: "error", blocker: true, selfFix: false },
  http_not_redirected: { group: "performance", severity: "error", selfFix: false },
  viewport_missing: { group: "performance", severity: "error", selfFix: false },
  cwv_lcp: { group: "performance", severity: "error", selfFix: false },
  mixed_content: { group: "performance", severity: "warning", selfFix: false },
  slow_response: { group: "performance", severity: "warning", selfFix: false },
  cwv_cls: { group: "performance", severity: "warning", selfFix: false },
  cwv_inp: { group: "performance", severity: "warning", selfFix: false },
  perf_score_low: { group: "performance", severity: "warning", selfFix: false },
  page_heavy: { group: "performance", severity: "notice", selfFix: false },
  // Nội dung
  thin_content: { group: "content", severity: "warning", selfFix: true, body: true },
  stale_content: { group: "content", severity: "notice", selfFix: true, body: true },
  // Cấu trúc và liên kết nội bộ
  broken_internal_link: { group: "structure", severity: "error", selfFix: true, body: true },
  link_to_redirect: { group: "structure", severity: "notice", selfFix: true, body: true },
  breadcrumb_missing: { group: "structure", severity: "notice", selfFix: false, body: true },
  generic_anchor: { group: "structure", severity: "notice", selfFix: true, body: true },
  internal_nofollow: { group: "structure", severity: "notice", selfFix: false, body: true },
  // Uy tín
  author_missing: { group: "authority", severity: "warning", selfFix: true, body: true },
  about_contact_missing: { group: "authority", severity: "warning", selfFix: false, body: true },
  // Đo lường và chuyển đổi
  analytics_missing: { group: "measurement", severity: "error", selfFix: false },
  service_no_cta: { group: "measurement", severity: "warning", selfFix: true, body: true },
} as const satisfies Record<string, CheckMeta>;

export type SeoCheckId = keyof typeof SEO_CHECKS;
export const SEO_CHECK_IDS = Object.keys(SEO_CHECKS) as SeoCheckId[];
const meta = (id: SeoCheckId): CheckMeta => SEO_CHECKS[id];
export const isSeoCheckId = (id: string): id is SeoCheckId => Object.hasOwn(SEO_CHECKS, id);

/**
 * Phân tích chuyên sâu mà bản miễn phí không làm (quét cả website, backlink, từ khoá, Search Console và GA4).
 * Mỗi mục ứng với một nhóm phép kiểm có thật trong công cụ SEO của Aegis; trang kết quả hiện thành khối mời đặt lịch, không có số liệu.
 */
export const SEO_DEEP_IDS = ["site", "authority", "keywords", "measurement"] as const;
export type SeoDeepId = (typeof SEO_DEEP_IDS)[number];
export const isSeoDeepId = (id: unknown): id is SeoDeepId => typeof id === "string" && (SEO_DEEP_IDS as readonly string[]).includes(id);

/** Một dòng bằng chứng: `key` là tên trường do công cụ trả về (nhãn hiển thị nằm ở src/content/main/tools/seo.ts) */
export type SeoEvidence = { key: string; value: string | string[] };

export type SeoFinding = { id: SeoCheckId; group: SeoGroupId; level: SeoLevel; selfFix: boolean; evidence: SeoEvidence[] };

/** Một dòng trong bảng chi tiết: mọi phép kiểm công cụ đã trả về, đạt hay chưa */
export type SeoCheckRow = { id: SeoCheckId; group: SeoGroupId; level: SeoLevel; status: "pass" | "fail" | "unmeasured" };

export type SeoGroupSummary = { id: SeoGroupId; weight: number; score: number | null; measured: number; total: number; blocker: boolean };

export type SeoSummary = {
  tool: "seo";
  version: typeof SEO_VERSION;
  /** "tool": điểm do công cụ SEO tính (bản 2) · "local": website tính lại bằng cùng công thức (bản 1) */
  scoredBy: "tool" | "local";
  checkedAt: string;
  status: SeoToolStatus;
  reason: string | null;
  page: { url: string; finalUrl: string; httpStatus: number; title: string | null; h1: string | null };
  /** Điểm tổng 0..100 (làm tròn); null khi không đọc được trang hoặc độ phủ dưới ngưỡng */
  score: number | null;
  band: SeoBand | null;
  /** Phần trọng số đã đo, 0..1 */
  coverage: number;
  groups: SeoGroupSummary[];
  /** Phép kiểm có lỗi, việc nên làm trước đứng đầu */
  findings: SeoFinding[];
  checklist: SeoCheckRow[];
  counts: { error: number; warning: number; notice: number };
  /** Số phép kiểm đã đo và không có lỗi */
  passed: number;
  /** Phép kiểm công cụ có trả về nhưng chưa đo được lần này */
  unmeasured: SeoCheckId[];
  links: { internalTotal: number; sampled: number };
  /** Số đo PageSpeed Insights (bản 2); null khi công cụ không đo tốc độ */
  psi: { mobile: SeoPsi | null; desktop: SeoPsi | null } | null;
};

const EVIDENCE_KEYS = [
  "status", "error", "chain", "final", "robots", "canonical", "canonicals", "title", "length", "h1", "at", "count", "total", "examples",
  "reasons", "blocks", "invalid", "selfReference", "ogTitle", "ogImage", "ms", "kb", "words", "min", "broken", "links", "sampled", "tried", "blocked", "agent",
  "lcp_ms", "cls", "inp_ms", "score", "other_tools", "months", "date", "about", "contact", "reason",
] as const;

const short = (value: string, max = 160) => (value.length > max ? `${value.slice(0, max - 1)}…` : value);

function evidenceText(value: unknown): string | null {
  if (typeof value === "string") return value.trim() ? short(value.trim()) : null;
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const item = value as Record<string, unknown>;
    const where = typeof item.href === "string" ? item.href : typeof item.url === "string" ? item.url : null;
    if (where === null) return null;
    return typeof item.status === "number" ? `${short(where, 140)} (${item.status})` : short(where, 140);
  }
  return null;
}

/** Chỉ giữ các trường đã biết, đổi về chuỗi ngắn: không đưa nguyên dữ liệu thô của công cụ xuống trình duyệt */
export function seoEvidence(details: Record<string, unknown> | null): SeoEvidence[] {
  if (!details) return [];
  const out: SeoEvidence[] = [];
  for (const key of EVIDENCE_KEYS) {
    const value = details[key];
    if (value === undefined || value === null) continue;
    if (typeof value === "boolean") {
      // Chỉ nêu điều đang thiếu (selfReference, ogTitle, ogImage, about, contact = false)
      if (!value) out.push({ key, value: "" });
      continue;
    }
    if (Array.isArray(value)) {
      const items = value.slice(0, 6).map(evidenceText).filter((item): item is string => item !== null);
      if (items.length) out.push({ key, value: items });
      continue;
    }
    const text = evidenceText(value);
    if (text !== null) out.push({ key, value: text });
  }
  return out;
}

/** Nhóm, mức, lỗi chặn của một phép kiểm: theo công cụ (bản 2) nếu hợp lệ, không thì theo bảng của website */
function profile(id: SeoCheckId, check: SeoToolCheck | undefined) {
  const local = meta(id);
  return {
    group: isGroupId(check?.group) ? check.group : local.group,
    severity: check?.severity ?? local.severity,
    blocker: check?.blocker ?? Boolean(local.blocker),
  };
}

const levelOf = (severity: SeoSeverity, blocker: boolean): SeoLevel => (blocker ? "blocker" : severity === "notice" ? "note" : severity);
const round1 = (value: number) => Math.round(value * 10) / 10;

type Row = { id: SeoCheckId; group: SeoGroupId; severity: SeoSeverity; blocker: boolean; measured: boolean; triggered: boolean; ratio: number };

/** Cùng công thức với `computeScores` của công cụ, trên các phép kiểm công cụ đã trả về */
export function computeLocal(rows: Row[]) {
  const groups = SEO_GROUP_IDS.map((id) => {
    const inGroup = rows.filter((row) => row.group === id);
    const scored = inGroup.filter((row) => row.measured && SEO_SEVERITY_WEIGHT[row.severity] > 0);
    let weightSum = 0;
    let penalty = 0;
    let blocker = false;
    for (const row of scored) {
      const weight = SEO_SEVERITY_WEIGHT[row.severity];
      weightSum += weight;
      penalty += weight * Math.min(1, row.ratio);
      if (row.triggered && row.blocker) blocker = true;
    }
    let score: number | null = weightSum ? 100 * (1 - penalty / weightSum) : null;
    if (score !== null && blocker) score = Math.min(score, BLOCKER_GROUP_CAP);
    return { id, weight: SEO_GROUP_WEIGHT[id], score: score === null ? null : round1(score), checksRun: inGroup.filter((row) => row.measured).length, checksTotal: inGroup.length, blocker };
  });
  let weightTotal = 0;
  let sum = 0;
  let coverage = 0;
  for (const group of groups) {
    if (group.score === null) continue;
    weightTotal += group.weight;
    sum += group.weight * group.score;
    coverage += group.checksTotal ? (group.weight * group.checksRun) / group.checksTotal : 0;
  }
  let total = weightTotal ? sum / weightTotal : null;
  if (total !== null && groups.some((group) => group.blocker)) total = Math.min(total, BLOCKER_TOTAL_CAP);
  return { total: total === null ? null : round1(total), coverage: Math.round(coverage), groups };
}

export function summarizeSeo(result: SeoToolResult): SeoSummary {
  const byId = new Map(result.checks.filter((check) => isSeoCheckId(check.id)).map((check) => [check.id as SeoCheckId, check]));
  const shell = result.page.jsShell || result.reason === "js_shell";

  // Chỉ những phép kiểm công cụ có trả về: bản 1 không có các mã tốc độ và các mã mới của bản 2
  const rows: Row[] = SEO_CHECK_IDS.filter((id) => byId.has(id)).map((id) => {
    const check = byId.get(id)!;
    const { group, severity, blocker } = profile(id, check);
    // Đã đo: công cụ báo đã chạy, và nếu phép kiểm cần thân trang thì trang không phải vỏ JavaScript
    const measured = check.ran && !(shell && meta(id).body);
    const triggered = measured && check.triggered;
    return { id, group, severity, blocker, measured, triggered, ratio: triggered ? (check.ratio ?? 1) : 0 };
  });

  const local = computeLocal(rows);
  const fromTool = result.score;
  // Bản 2: dùng nguyên điểm của công cụ. Trang vỏ JavaScript: website loại các phép kiểm cần thân trang nên tự tính lại cho khớp.
  const useTool = Boolean(fromTool && !shell);
  const total = useTool ? fromTool!.total : local.total;
  const coverage = (useTool ? fromTool!.coverage : local.coverage) / 100;
  const toolGroups = new Map((useTool ? fromTool!.groups : []).filter((group) => isGroupId(group.id)).map((group) => [group.id as SeoGroupId, group]));

  const groups: SeoGroupSummary[] = local.groups.map((group) => {
    const tool = toolGroups.get(group.id);
    const score = tool ? tool.score : group.score;
    return {
      id: group.id,
      weight: group.weight,
      score: score === null ? null : Math.round(score),
      measured: tool ? tool.checksRun : group.checksRun,
      total: tool ? tool.checksTotal : group.checksTotal,
      blocker: tool ? tool.blocker : group.blocker,
    };
  });

  const findings: SeoFinding[] = [];
  const checklist: SeoCheckRow[] = [];
  const unmeasured: SeoCheckId[] = [];
  const counts = { error: 0, warning: 0, notice: 0 };
  let passed = 0;
  for (const row of rows) {
    const level = levelOf(row.severity, row.blocker);
    checklist.push({ id: row.id, group: row.group, level, status: !row.measured ? "unmeasured" : row.triggered ? "fail" : "pass" });
    if (!row.measured) {
      unmeasured.push(row.id);
      continue;
    }
    if (!row.triggered) {
      passed += 1;
      continue;
    }
    counts[row.severity] += 1;
    findings.push({ id: row.id, group: row.group, level, selfFix: meta(row.id).selfFix, evidence: seoEvidence(byId.get(row.id)!.details) });
  }
  // Việc nên làm trước: lỗi chặn, lỗi, nên sửa, lưu ý; cùng mức thì việc khách tự sửa được lên trước, rồi theo thứ tự của bảng
  findings.sort((a, b) => LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level] || Number(b.selfFix) - Number(a.selfFix) || SEO_CHECK_IDS.indexOf(a.id) - SEO_CHECK_IDS.indexOf(b.id));

  const readable = result.status !== "unreadable";
  const score = readable && total !== null && coverage >= SEO_MIN_COVERAGE ? Math.round(total) : null;

  return {
    tool: "seo",
    version: SEO_VERSION,
    scoredBy: useTool ? "tool" : "local",
    checkedAt: result.checkedAt,
    status: result.status,
    reason: result.reason,
    page: { url: result.page.requestedUrl, finalUrl: result.page.finalUrl, httpStatus: result.page.httpStatus, title: result.page.title, h1: result.page.h1[0] ?? null },
    score,
    band: score === null ? null : seoBand(score),
    coverage: Math.round(coverage * 100) / 100,
    groups,
    findings,
    checklist,
    counts,
    passed,
    unmeasured,
    links: result.links,
    psi: result.psi,
  };
}
