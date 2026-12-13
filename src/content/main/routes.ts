/**
 * Bảng địa chỉ của website chính bản 2.0 (tiếng Việt ở gốc, tiếng Anh ở /en; lên gốc ngày 2026-12-08).
 * MỘT nguồn duy nhất cho: liên kết, canonical, hreflang, sitemap, nút đổi ngôn ngữ.
 *
 * - `SITE_BASE`: tiền tố khi cần dựng một bản xem trước (ví dụ "/demo4": trang mang noindex, không vào sitemap).
 *   Website đang chạy ở gốc nên để "". Muốn xem trước lại thì đặt tiền tố và dời các trang vào thư mục cùng tên.
 * - Trang chỉ có tiếng Việt thì `en: null` (seminar): không khai báo hreflang, nút EN dẫn về trang chủ tiếng Anh.
 * - Không đặt file này phụ thuộc vào thứ gì khác: script QA và kiểm thử đọc thẳng nó.
 */
export type SiteLang = "vi" | "en";

export const SITE_BASE: string = "";

/** Đang xem trước (chưa lên gốc): trang mang noindex, không vào sitemap, không nạp mã đo lường */
export const SITE_PREVIEW = SITE_BASE !== "";

export const SITE_ROUTES = {
  home: { vi: "", en: "" },
  webapp: { vi: "/web-app", en: "/web-app" },
  marketing: { vi: "/marketing-thue-ngoai", en: "/marketing-outsourcing" },
  training: { vi: "/dao-tao-ai", en: "/ai-training" },
  automation: { vi: "/tu-dong-hoa", en: "/automation" },
  seminar: { vi: "/seminar", en: null },
  // Công cụ miễn phí (phễu 2026-12-12): danh mục và từng công cụ. Trang nào đã mở thì có khoá trong SITE_LIVE (shell.ts).
  tools: { vi: "/cong-cu", en: "/free-tools" },
  toolSeo: { vi: "/cong-cu/kiem-tra-website", en: "/free-tools/seo-audit" },
  toolTech: { vi: "/cong-cu/kiem-tra-cong-nghe", en: "/free-tools/technology-check" },
  toolCost: { vi: "/cong-cu/chi-phi-doi-marketing", en: "/free-tools/team-cost" },
  toolPlan: { vi: "/cong-cu/ke-hoach-marketing", en: "/free-tools/marketing-growth" },
  // Báo cáo khách tự xin qua email: địa chỉ thật là /bao-cao/<mã>. Trang riêng, noindex, không bao giờ nằm trong SITE_LIVE hay sitemap.
  report: { vi: "/bao-cao", en: "/report" },
  n8n: { vi: "/cong-cu/n8n", en: null },
  blog: { vi: "/blog", en: "/blog" },
  about: { vi: "/ve-aegis", en: "/about" },
  contact: { vi: "/lien-he", en: "/contact" },
  privacy: { vi: "/chinh-sach-bao-mat", en: "/privacy" },
} as const satisfies Record<string, { vi: string; en: string | null }>;

export type RouteKey = keyof typeof SITE_ROUTES;

const prefix = (lang: SiteLang) => `${SITE_BASE}${lang === "en" ? "/en" : ""}`;

/** Trang `key` có bản ở ngôn ngữ `lang` không */
export const hasRoute = (lang: SiteLang, key: RouteKey) => SITE_ROUTES[key][lang] !== null;

/**
 * Địa chỉ của trang `key` ở ngôn ngữ `lang`; `tail` nối thêm phía sau (ví dụ "/ten-bai").
 * Trang không có bản ở ngôn ngữ đó thì trả về trang chủ của ngôn ngữ ấy (để nút đổi ngôn ngữ không dẫn vào 404).
 */
export function siteHref(lang: SiteLang, key: RouteKey = "home", tail = ""): string {
  const path = SITE_ROUTES[key][lang];
  if (path === null) return prefix(lang) || "/";
  return `${prefix(lang)}${path}${tail}` || "/";
}

/** Hai địa chỉ của cùng một trang (cho nút đổi ngôn ngữ). `tail` chỉ nối khi hai bản dùng chung phần đuôi. */
export const siteAlt = (key: RouteKey, tail = ""): Record<SiteLang, string> => ({
  vi: siteHref("vi", key, tail),
  en: siteHref("en", key, hasRoute("en", key) ? tail : ""),
});

/** Cặp hreflang cho metadata; null nếu trang chỉ có một ngôn ngữ */
export function siteLanguages(key: RouteKey, tail = ""): Record<"vi" | "en" | "x-default", string> | null {
  if (!hasRoute("en", key)) return null;
  const vi = siteHref("vi", key, tail);
  return { vi, en: siteHref("en", key, tail), "x-default": vi };
}

/** Mọi trang tĩnh trong bảng, theo từng ngôn ngữ có thật (cho sitemap và bài QA) */
export function siteStaticPaths(): { key: RouteKey; lang: SiteLang; href: string }[] {
  const out: { key: RouteKey; lang: SiteLang; href: string }[] = [];
  for (const key of Object.keys(SITE_ROUTES) as RouteKey[]) {
    for (const lang of ["vi", "en"] as const) {
      if (hasRoute(lang, key)) out.push({ key, lang, href: siteHref(lang, key) });
    }
  }
  return out;
}
