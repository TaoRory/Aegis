import type { SeoToolResult, SeoToolStatus } from "./types";

/**
 * Lớp chuyển đổi kết quả: từ kết quả thô theo từng phép kiểm của công cụ SEO sang bản tóm tắt công khai của website.
 * Cách chấm theo đề xuất phễu 2026-12-12 (mục B2), công khai trên trang công cụ cùng mã phiên bản:
 * - bốn nhóm: 35% được tìm và lập chỉ mục, 25% nội dung trên trang, 20% liên kết và cấu trúc, 20% trải nghiệm kỹ thuật;
 * - điểm nhóm = số phép kiểm đạt / số phép kiểm đã đo (phép kiểm mức "lưu ý" không tính điểm, chỉ hiển thị);
 * - điểm tổng chuẩn hoá theo phần trọng số đã đo, và chỉ hiện khi đo được từ 70% trọng số;
 * - không dùng điểm một trang để kết luận về cả tên miền hay thứ hạng trên Google.
 * Thuần logic: kiểm thử được bằng kết quả mẫu, so với điểm tính tay.
 */
export const SEO_VERSION = "seo-v1";
export const SEO_MIN_COVERAGE = 0.7;

export const SEO_GROUP_IDS = ["find", "content", "links", "tech"] as const;
export type SeoGroupId = (typeof SEO_GROUP_IDS)[number];
export const SEO_GROUP_WEIGHT: Record<SeoGroupId, number> = { find: 35, content: 25, links: 20, tech: 20 };

/** blocker: chặn hẳn việc được tìm thấy · error · warning · note: lưu ý, không tính điểm */
export type SeoLevel = "blocker" | "error" | "warning" | "note";
const LEVEL_ORDER: Record<SeoLevel, number> = { blocker: 0, error: 1, warning: 2, note: 3 };

type CheckMeta = {
  group: SeoGroupId;
  level: SeoLevel;
  /** Khách có thể tự sửa mà không cần lập trình viên (dùng để xếp việc nên làm trước) */
  selfFix: boolean;
  /** Cần đọc được phần thân trang; trang dựng bằng JavaScript phía trình duyệt thì coi như chưa đo */
  body?: boolean;
};

/** Các phép kiểm website nhận từ công cụ (mã của hợp đồng public-check-v1). Mã lạ bị bỏ qua, mã thiếu coi là chưa đo. */
export const SEO_CHECKS = {
  // Được tìm và lập chỉ mục
  http_4xx: { group: "find", level: "blocker", selfFix: false },
  http_5xx: { group: "find", level: "blocker", selfFix: false },
  blocked_by_robots: { group: "find", level: "blocker", selfFix: false },
  robots_blocks_all: { group: "find", level: "blocker", selfFix: false },
  noindex_page: { group: "find", level: "blocker", selfFix: false },
  canonical_other: { group: "find", level: "error", selfFix: false },
  canonical_multiple: { group: "find", level: "error", selfFix: false },
  canonical_missing: { group: "find", level: "warning", selfFix: false },
  redirect_chain: { group: "find", level: "warning", selfFix: false },
  robots_missing: { group: "find", level: "warning", selfFix: false },
  sitemap_missing: { group: "find", level: "warning", selfFix: false },
  redirect_302: { group: "find", level: "note", selfFix: false },
  sitemap_not_in_robots: { group: "find", level: "note", selfFix: false },
  ai_bots_blocked: { group: "find", level: "note", selfFix: false },
  // Nội dung trên trang
  title_missing: { group: "content", level: "error", selfFix: true },
  h1_missing: { group: "content", level: "error", selfFix: true, body: true },
  title_too_long: { group: "content", level: "warning", selfFix: true },
  title_too_short: { group: "content", level: "warning", selfFix: true },
  meta_desc_missing: { group: "content", level: "warning", selfFix: true },
  h1_multiple: { group: "content", level: "warning", selfFix: true, body: true },
  img_alt_missing: { group: "content", level: "warning", selfFix: true, body: true },
  thin_content: { group: "content", level: "warning", selfFix: true, body: true },
  lang_missing: { group: "content", level: "warning", selfFix: false },
  meta_desc_too_long: { group: "content", level: "note", selfFix: true },
  heading_skip: { group: "content", level: "note", selfFix: true, body: true },
  og_missing: { group: "content", level: "note", selfFix: false },
  schema_missing: { group: "content", level: "note", selfFix: false },
  // Liên kết và cấu trúc
  broken_internal_link: { group: "links", level: "error", selfFix: true, body: true },
  link_to_redirect: { group: "links", level: "warning", selfFix: true, body: true },
  generic_anchor: { group: "links", level: "warning", selfFix: true, body: true },
  schema_invalid: { group: "links", level: "warning", selfFix: false },
  hreflang_invalid: { group: "links", level: "warning", selfFix: false },
  internal_nofollow: { group: "links", level: "note", selfFix: false, body: true },
  breadcrumb_missing: { group: "links", level: "note", selfFix: false, body: true },
  url_unfriendly: { group: "links", level: "note", selfFix: false },
  // Trải nghiệm kỹ thuật
  https_missing: { group: "tech", level: "error", selfFix: false },
  http_not_redirected: { group: "tech", level: "error", selfFix: false },
  viewport_missing: { group: "tech", level: "error", selfFix: false },
  mixed_content: { group: "tech", level: "warning", selfFix: false },
  slow_response: { group: "tech", level: "warning", selfFix: false },
  page_heavy: { group: "tech", level: "note", selfFix: false },
} as const satisfies Record<string, CheckMeta>;

export type SeoCheckId = keyof typeof SEO_CHECKS;
export const SEO_CHECK_IDS = Object.keys(SEO_CHECKS) as SeoCheckId[];
const meta = (id: SeoCheckId): CheckMeta => SEO_CHECKS[id];
export const isSeoCheckId = (id: string): id is SeoCheckId => Object.hasOwn(SEO_CHECKS, id);

/** Một dòng bằng chứng: `key` là tên trường do công cụ trả về (nhãn hiển thị nằm ở src/content/main/tools/seo.ts) */
export type SeoEvidence = { key: string; value: string | string[] };

export type SeoFinding = { id: SeoCheckId; group: SeoGroupId; level: SeoLevel; selfFix: boolean; evidence: SeoEvidence[] };

export type SeoSummary = {
  tool: "seo";
  version: typeof SEO_VERSION;
  checkedAt: string;
  status: SeoToolStatus;
  reason: string | null;
  page: { url: string; finalUrl: string; httpStatus: number; title: string | null; h1: string | null };
  /** Điểm tổng 0..100; null khi không đọc được trang hoặc độ phủ dưới ngưỡng */
  score: number | null;
  /** Phần trọng số đã đo, 0..1 */
  coverage: number;
  groups: { id: SeoGroupId; score: number | null; measured: number; total: number }[];
  /** Phép kiểm có lỗi, việc nên làm trước đứng đầu */
  findings: SeoFinding[];
  /** Số phép kiểm tính điểm đã đạt */
  passed: number;
  /** Phép kiểm tính điểm chưa đo được lần này */
  unmeasured: SeoCheckId[];
  links: { internalTotal: number; sampled: number };
};

const EVIDENCE_KEYS = [
  "status", "error", "chain", "final", "robots", "canonical", "canonicals", "title", "length", "h1", "at", "count", "total", "examples",
  "reasons", "blocks", "invalid", "selfReference", "ogTitle", "ogImage", "ms", "kb", "words", "min", "broken", "links", "sampled", "tried", "blocked", "agent",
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
      // Chỉ nêu điều đang thiếu (selfReference, ogTitle, ogImage = false)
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

export function summarizeSeo(result: SeoToolResult): SeoSummary {
  const byId = new Map(result.checks.filter((check) => isSeoCheckId(check.id)).map((check) => [check.id as SeoCheckId, check]));
  const shell = result.page.jsShell || result.reason === "js_shell";
  /** Đã đo: công cụ báo đã chạy, và nếu phép kiểm cần thân trang thì trang không phải vỏ JavaScript */
  const measured = (id: SeoCheckId) => Boolean(byId.get(id)?.ran) && !(shell && meta(id).body);

  const findings: SeoFinding[] = [];
  const unmeasured: SeoCheckId[] = [];
  let passed = 0;

  const groups = SEO_GROUP_IDS.map((group) => {
    const scored = SEO_CHECK_IDS.filter((id) => meta(id).group === group && meta(id).level !== "note");
    let groupMeasured = 0;
    let groupPassed = 0;
    for (const id of scored) {
      if (!measured(id)) {
        unmeasured.push(id);
        continue;
      }
      groupMeasured += 1;
      if (!byId.get(id)!.triggered) groupPassed += 1;
    }
    passed += groupPassed;
    return { id: group, score: groupMeasured ? Math.round((100 * groupPassed) / groupMeasured) : null, measured: groupMeasured, total: scored.length, ratio: groupMeasured ? groupPassed / groupMeasured : 0 };
  });

  for (const id of SEO_CHECK_IDS) {
    const check = byId.get(id);
    if (!check || !measured(id) || !check.triggered) continue;
    const { group, level, selfFix } = meta(id);
    findings.push({ id, group, level, selfFix, evidence: seoEvidence(check.details) });
  }
  // Việc nên làm trước: mức độ cản trở tìm kiếm, rồi tới việc khách tự sửa được, rồi theo thứ tự của bảng
  findings.sort((a, b) => LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level] || Number(b.selfFix) - Number(a.selfFix) || SEO_CHECK_IDS.indexOf(a.id) - SEO_CHECK_IDS.indexOf(b.id));

  let measuredWeight = 0;
  let earned = 0;
  for (const group of groups) {
    if (!group.total) continue;
    const share = (SEO_GROUP_WEIGHT[group.id] * group.measured) / group.total;
    measuredWeight += share;
    earned += share * group.ratio;
  }
  const coverage = measuredWeight / 100;
  const readable = result.status !== "unreadable";
  const score = readable && measuredWeight > 0 && coverage >= SEO_MIN_COVERAGE ? Math.round((100 * earned) / measuredWeight) : null;

  return {
    tool: "seo",
    version: SEO_VERSION,
    checkedAt: result.checkedAt,
    status: result.status,
    reason: result.reason,
    page: { url: result.page.requestedUrl, finalUrl: result.page.finalUrl, httpStatus: result.page.httpStatus, title: result.page.title, h1: result.page.h1[0] ?? null },
    score,
    coverage: Math.round(coverage * 100) / 100,
    groups: groups.map(({ id, score: groupScore, measured: groupMeasured, total }) => ({ id, score: groupScore, measured: groupMeasured, total })),
    findings,
    passed,
    unmeasured,
    links: result.links,
  };
}
