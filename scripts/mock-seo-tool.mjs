// Máy chủ GIẢ LẬP cổng POST /api/public/check của công cụ SEO (hợp đồng public-check-v1), chỉ dùng để thử website trên máy.
// Không gọi mạng, không đọc trang thật: trả kết quả mẫu theo tên miền trong địa chỉ được hỏi.
//
// Chạy:  node scripts/mock-seo-tool.mjs 3312
// Rồi build và chạy website với:  SEO_TOOL_URL=http://localhost:3312  SEO_TOOL_TOKEN=khoa-thu-tren-may
//
// Tên miền → kết quả:
//   sach.*       trang đạt mọi phép kiểm
//   khong-doc.*  trang trả 404 (status "unreadable")
//   js.*         trang dựng bằng JavaScript (status "partial", reason "js_shell")
//   loi.*        cổng trả 500 · ban.* cổng trả 429 · cam.* cổng trả 403
//   còn lại      trang có năm phát hiện (điểm tính tay: 87)
import { readFileSync } from "node:fs";
import { createServer } from "node:http";

const port = Number(process.argv[2] ?? 3312);
const TOKEN = process.env.MOCK_SEO_TOKEN ?? "khoa-thu-tren-may";

// Lấy danh sách mã phép kiểm từ chính bảng của website để hai bên không lệch nhau
const source = readFileSync(new URL("../src/lib/tools/seo/score.ts", import.meta.url), "utf8");
const table = source.slice(source.indexOf("export const SEO_CHECKS = {"), source.indexOf("} as const satisfies"));
const IDS = [...table.matchAll(/^\s{2}(\w+): \{ group:/gm)].map((m) => m[1]);
const BODY = new Set([...table.matchAll(/^\s{2}(\w+): \{[^}]*body: true/gm)].map((m) => m[1]));

const DETAILS = {
  meta_desc_missing: {},
  sitemap_missing: { tried: ["/sitemap.xml", "/sitemap_index.xml"] },
  og_missing: { ogTitle: true, ogImage: false },
  img_alt_missing: { count: 4, total: 11, examples: ["/images/banner-1.jpg", "/images/san-pham-2.jpg"] },
  generic_anchor: { count: 3, examples: ["xem thêm", "tại đây"] },
  http_4xx: { status: 404 },
};

function result(url) {
  const host = new URL(url).hostname;
  const kind = host.split(".")[0];
  const unreadable = kind === "khong-doc";
  const shell = kind === "js";
  const triggered = kind === "sach" || shell ? [] : unreadable ? ["http_4xx"] : ["meta_desc_missing", "sitemap_missing", "og_missing", "img_alt_missing", "generic_anchor"];
  const ran = (id) => (unreadable ? id === "http_4xx" || id === "http_5xx" : !(shell && BODY.has(id)));
  return {
    version: "public-check-v1",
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
    checks: IDS.map((id) => ({ id, ran: ran(id), triggered: ran(id) && triggered.includes(id), details: triggered.includes(id) ? (DETAILS[id] ?? {}) : null })),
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
