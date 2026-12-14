// Máy chủ GIẢ LẬP cổng POST /api/public/check của công cụ SEO (hợp đồng public-check-v2, có nhánh v1), chỉ dùng để thử website trên máy.
// Không gọi mạng, không đọc trang thật, không gọi PageSpeed: trả kết quả mẫu theo tên miền trong địa chỉ được hỏi.
// Điểm của bản 2 tính bằng đúng công thức của công cụ (computeScores, chép lại ở dưới) để website hiện "điểm do công cụ chấm".
//
// Chạy:  node scripts/mock-seo-tool.mjs 3312
// Rồi build và chạy website với:  SEO_TOOL_URL=http://localhost:3312  SEO_TOOL_TOKEN=khoa-thu-tren-may
//
// Tên miền → kết quả:
//   sach.*       trang đạt mọi phép kiểm, tốc độ tốt
//   khong-doc.*  trang trả 404 (status "unreadable", không có điểm)
//   js.*         trang dựng bằng JavaScript (status "partial", reason "js_shell")
//   v1.*         trả lời theo hợp đồng cũ public-check-v1 (không điểm, không tốc độ): website tự chấm
//   loi.*        cổng trả 500 · ban.* cổng trả 429 · cam.* cổng trả 403
//   còn lại      trang có sáu phát hiện, trong đó LCP trên di động chậm (điểm tính tay: 94; trả theo bản 1 thì website tự chấm, cũng ra 94 với độ phủ 80%)
import { readFileSync } from "node:fs";
import { createServer } from "node:http";

const port = Number(process.argv[2] ?? 3312);
const TOKEN = process.env.MOCK_SEO_TOKEN ?? "khoa-thu-tren-may";

// Lấy danh sách mã phép kiểm từ chính bảng của website để hai bên không lệch nhau
const source = readFileSync(new URL("../src/lib/tools/seo/score.ts", import.meta.url), "utf8");
const table = source.slice(source.indexOf("export const SEO_CHECKS = {"), source.indexOf("} as const satisfies"));
const DEFS = Object.fromEntries(
  [...table.matchAll(/^\s{2}(\w+): \{ group: "(\w+)", severity: "(\w+)"([^}]*)\}/gm)].map((m) => [m[1], { group: m[2], severity: m[3], blocker: m[4].includes("blocker: true"), body: m[4].includes("body: true") }]),
);
const IDS = Object.keys(DEFS);
const BODY = new Set(IDS.filter((id) => DEFS[id].body));
/** Mã chỉ có ở bản 2 (tốc độ và phép kiểm mới): trả lời theo bản 1 thì không có */
const V2_ONLY = new Set(["cwv_lcp", "cwv_cls", "cwv_inp", "perf_score_low", "home_noindex", "stale_content", "author_missing", "about_contact_missing", "analytics_missing", "service_no_cta"]);
const GROUPS = { crawl: 20, onpage: 20, performance: 15, content: 15, structure: 10, authority: 10, measurement: 10 };
const SEVERITY = { error: 3, warning: 2, notice: 0 };
const round1 = (n) => Math.round(n * 10) / 10;

// Chép từ computeScores của công cụ: điểm nhóm = 100 × (1 − Σ trọng số × tỷ lệ / Σ trọng số); lỗi chặn: nhóm ≤ 40, tổng ≤ 60
function computeScores(checks) {
  const groups = Object.entries(GROUPS).map(([id, weight]) => {
    const inGroup = checks.filter((check) => check.group === id);
    let sum = 0;
    let penalty = 0;
    let blocker = false;
    for (const check of inGroup) {
      if (!check.ran || !SEVERITY[check.severity]) continue;
      sum += SEVERITY[check.severity];
      if (check.triggered) {
        penalty += SEVERITY[check.severity] * Math.min(1, check.ratio);
        if (check.blocker) blocker = true;
      }
    }
    let score = sum ? 100 * (1 - penalty / sum) : null;
    if (score !== null && blocker) score = Math.min(score, 40);
    return { id, weight, score: score === null ? null : round1(score), checksRun: inGroup.filter((check) => check.ran).length, checksTotal: inGroup.length, blocker, partial: inGroup.some((check) => !check.ran) };
  });
  let weights = 0;
  let total = 0;
  let coverage = 0;
  for (const group of groups) {
    if (group.score === null) continue;
    weights += group.weight;
    total += group.weight * group.score;
    coverage += (group.weight * group.checksRun) / group.checksTotal;
  }
  const blockers = checks.filter((check) => check.triggered && check.blocker).map((check) => check.id);
  let value = weights ? total / weights : null;
  if (value !== null && blockers.length) value = Math.min(value, 60);
  const band = value === null ? null : value >= 85 ? "good" : value >= 65 ? "warn" : "bad";
  const counts = { error: 0, warning: 0, notice: 0 };
  for (const check of checks) if (check.triggered) counts[check.severity] += 1;
  return { total: value === null ? null : round1(value), coverage: Math.round(coverage), band, groups, blockers, counts };
}

const DETAILS = {
  meta_desc_missing: {},
  sitemap_missing: { tried: ["/sitemap.xml", "/sitemap_index.xml"] },
  og_missing: { ogTitle: true, ogImage: false },
  img_alt_missing: { count: 4, total: 11, examples: ["/images/banner-1.jpg", "/images/san-pham-2.jpg"] },
  generic_anchor: { count: 3, examples: ["xem thêm", "tại đây"] },
  http_4xx: { status: 404 },
  cwv_lcp: { lcp_ms: 3100 },
};
/** Tỷ lệ mức độ của phát hiện (công cụ trả về; 1 = toàn bộ) */
const RATIO = { img_alt_missing: 4 / 11 };

const PSI = {
  sach: { mobile: { perfScore: 94, lcpMs: 1800, inpMs: 120, cls: 0.02, fieldData: true }, desktop: { perfScore: 99, lcpMs: 700, inpMs: 60, cls: 0, fieldData: true } },
  mau: { mobile: { perfScore: 62, lcpMs: 3100, inpMs: null, cls: 0.04, fieldData: false }, desktop: { perfScore: 91, lcpMs: 1400, inpMs: null, cls: 0.01, fieldData: false } },
};

function result(url) {
  const host = new URL(url).hostname;
  const kind = host.split(".")[0];
  const v1 = kind === "v1";
  const unreadable = kind === "khong-doc";
  const shell = kind === "js";
  const issues = ["meta_desc_missing", "sitemap_missing", "og_missing", "img_alt_missing", "generic_anchor", ...(v1 ? [] : ["cwv_lcp"])];
  const triggered = kind === "sach" || shell ? [] : unreadable ? ["http_4xx"] : issues;
  // Mã tốc độ chỉ chạy khi có số đo PageSpeed; trang chủ mới chạy home_noindex
  const isHome = new URL(url).pathname === "/";
  const ran = (id) => (unreadable ? id === "http_4xx" || id === "http_5xx" : !(shell && BODY.has(id)) && !(id === "home_noindex" && !isHome) && !(shell && id.startsWith("cwv_")));
  const ids = v1 ? IDS.filter((id) => !V2_ONLY.has(id)) : IDS;
  const checks = ids.map((id) => {
    const base = { id, ran: ran(id), triggered: ran(id) && triggered.includes(id), details: triggered.includes(id) ? (DETAILS[id] ?? {}) : null };
    if (v1) return base;
    const def = DEFS[id];
    return { ...base, group: def.group, severity: def.severity, blocker: def.blocker, ratio: base.triggered ? (RATIO[id] ?? 1) : 0 };
  });
  const score = v1 ? undefined : computeScores(checks);
  return {
    version: v1 ? "public-check-v1" : "public-check-v2",
    checkedAt: new Date().toISOString(),
    status: unreadable ? "unreadable" : shell ? "partial" : "ok",
    reason: unreadable ? "http_error" : shell ? "js_shell" : null,
    page: {
      requestedUrl: url,
      finalUrl: url,
      httpStatus: unreadable ? 404 : 200,
      ms: 280,
      bytes: 48_000,
      redirects: [],
      title: unreadable ? null : "Trang mẫu",
      metaDescription: null,
      h1: unreadable || shell ? [] : ["Trang mẫu"],
      lang: "vi",
      canonical: url,
      wordCount: shell ? 0 : 640,
      pageType: "other",
      jsShell: shell,
    },
    site: { origin: new URL(url).origin, https: true, httpRedirectsToHttps: true, robotsFound: true, sitemapFound: !triggered.includes("sitemap_missing") },
    links: { internalTotal: unreadable ? 0 : 24, sampled: unreadable ? 0 : 15 },
    checks,
    ...(v1 ? {} : { score: unreadable ? { ...score, total: null, band: null } : score, psi: unreadable || shell ? null : (PSI[kind] ?? PSI.mau) }),
  };
}

const send = (res, status, body) => {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
};

createServer((req, res) => {
  if (req.method !== "POST" || req.url !== "/api/public/check") return send(res, 404, { error: "not_found" });
  if (req.headers.authorization !== `Bearer ${TOKEN}`) return send(res, 401, { error: "unauthorized" });
  let raw = "";
  req.on("data", (chunk) => (raw += chunk));
  req.on("end", () => {
    let url;
    try {
      url = new URL(JSON.parse(raw).url);
    } catch {
      return send(res, 400, { error: "invalid_url" });
    }
    const kind = url.hostname.split(".")[0];
    if (kind === "loi") return send(res, 500, { error: "internal" });
    if (kind === "ban") return send(res, 429, { error: "busy" });
    if (kind === "cam") return send(res, 403, { error: "forbidden_target" });
    console.log(`[mock] ${url.hostname}`);
    send(res, 200, result(url.toString()));
  });
}).listen(port, () => console.log(`Công cụ SEO giả lập (${IDS.length} phép kiểm) đang nghe ở http://localhost:${port}`));
