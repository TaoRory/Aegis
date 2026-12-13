import type { Chrome, ChromeNavItem } from "./chrome";
import { siteAlt, siteHref, type RouteKey, type SiteLang } from "./routes";

/**
 * Chữ của "khung" bản 2.0 (header, footer, con trỏ) và hàm dựng khung cho từng trang.
 *
 * `SITE_LIVE`: những trang ĐÃ dựng xong ở bản xem trước. Menu và chân trang chỉ hiện mục nằm trong danh sách này,
 * để bản xem trước không có liên kết chết. Dựng xong trang nào thì thêm khoá của trang đó vào đây.
 * Công cụ miễn phí (phễu 2026-12-12): "tools" là trang danh mục, mỗi công cụ một khoá ("toolSeo", "toolTech"…), mở lần lượt.
 * "toolSeo" tự bật khi máy chủ có SEO_TOOL_URL + SEO_TOOL_TOKEN (cổng kiểm tra trên VPS): thiếu thì trang ẩn, không hiện bản rỗng.
 * "toolPlan" tự bật khi máy chủ có (OPENAI_API_KEY hoặc AI_GATEWAY_API_KEY) + UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN: thiếu thì trang ẩn.
 * Trang báo cáo gửi qua email ("report") KHÔNG nằm ở đây: đó là trang riêng của từng khách, mang noindex và không vào sitemap.
 * Kho workflow n8n ("n8n") đã gác ngày 2026-12-12.
 * Chủ dự án (2026-12-05): tạm ẨN Đào tạo AI vì chưa có sản phẩm; đưa "Web app · tài sản số" và Marketing lên trước.
 * "training", "seminar", "automation" vì vậy chưa nằm trong danh sách; trang của chúng cũng chưa dựng.
 */
const SEO_TOOL_READY = Boolean(process.env.SEO_TOOL_URL && process.env.SEO_TOOL_TOKEN);

/** Kế hoạch Marketing do AI soạn: cần khoá OpenAI hoặc khoá AI Gateway, và kho đếm chung (trần số lượt mỗi ngày cho cả website) */
const PLAN_TOOL_READY = Boolean((process.env.OPENAI_API_KEY || process.env.AI_GATEWAY_API_KEY) && process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN);

export const SITE_LIVE: readonly RouteKey[] = [
  "home",
  "webapp",
  "marketing",
  "about",
  "contact",
  "privacy",
  "tools",
  ...(SEO_TOOL_READY ? (["toolSeo"] as const) : []),
  "toolTech",
  "toolCost",
  ...(PLAN_TOOL_READY ? (["toolPlan"] as const) : []),
];

/** Trang `key` đã mở chưa (trang chưa mở thì route trả 404 và không có liên kết nào dẫn tới) */
export const isLive = (key: RouteKey) => SITE_LIVE.includes(key);

type ShellCopy = {
  nav: Partial<Record<RouteKey, string>>;
  cta: string;
  labels: Chrome["labels"];
  cursor: Chrome["cursor"];
  footer: { tagline: string; products: string; company: string; other: string; rights: string };
  pages: Partial<Record<RouteKey, string>>;
};

const copy: Record<SiteLang, ShellCopy> = {
  vi: {
    nav: { webapp: "Web app", marketing: "Marketing", training: "Đào tạo AI", automation: "Tự động hoá", tools: "Công cụ miễn phí", blog: "Blog", about: "Về Aegis" },
    cta: "Nhận tư vấn",
    labels: { skip: "Bỏ qua đến nội dung chính", home: "Aegis, trang chủ", nav: "Điều hướng chính", lang: "Ngôn ngữ", menu: "Menu", close: "Đóng" },
    cursor: { view: "Xem", drag: "Kéo", open: "Mở", read: "Đọc" },
    footer: { tagline: "Đồng hành cùng doanh nghiệp qua từng giai đoạn phát triển.", products: "Giải pháp", company: "Công ty", other: "Khác", rights: "© Aegis" },
    pages: { webapp: "Giải pháp công nghệ", marketing: "Marketing & Tăng trưởng", training: "Đào tạo AI", automation: "Tự động hoá", seminar: "Seminar", contact: "Liên hệ", privacy: "Chính sách bảo mật" },
  },
  en: {
    nav: { webapp: "Web apps", marketing: "Marketing", training: "AI training", automation: "Automation", tools: "Free tools", blog: "Blog", about: "About" },
    cta: "Talk to us",
    labels: { skip: "Skip to main content", home: "Aegis, home", nav: "Main navigation", lang: "Language", menu: "Menu", close: "Close" },
    cursor: { view: "View", drag: "Drag", open: "Open", read: "Read" },
    footer: { tagline: "Your partner at every stage of growth.", products: "Solutions", company: "Company", other: "Other", rights: "© Aegis" },
    pages: { webapp: "Digital Engineering", marketing: "Marketing & Growth", training: "AI training", automation: "Automation", contact: "Contact", privacy: "Privacy policy" },
  },
};

const NAV_ORDER: RouteKey[] = ["webapp", "marketing", "training", "automation", "tools", "blog", "about"];

/**
 * Khung của một trang bản 2.0.
 * @param key  trang đang dựng (để nút EN/VI dẫn sang đúng trang tương ứng)
 * @param tail phần đuôi dùng chung cho cả hai ngôn ngữ; bài blog có slug theo ngôn ngữ thì đừng truyền (đổi ngôn ngữ về danh sách bài)
 */
export function mainChrome(lang: SiteLang, key: RouteKey = "home", tail = ""): Chrome {
  const t = copy[lang];
  const link = (route: RouteKey, label: string | undefined) => (label && isLive(route) ? [{ label, href: siteHref(lang, route) }] : []);
  const nav: ChromeNavItem[] = NAV_ORDER.flatMap((route) => link(route, t.nav[route]).map((item) => ({ key: route, ...item })));
  const columns = [
    { title: t.footer.products, links: (["webapp", "marketing", "training", "automation", "seminar"] as const).flatMap((route) => link(route, t.pages[route])) },
    { title: t.footer.company, links: [...link("about", t.nav.about), ...link("blog", t.nav.blog), ...link("contact", t.pages.contact)] },
    { title: t.footer.other, links: [...link("tools", t.nav.tools), ...link("privacy", t.pages.privacy)] },
  ].filter((column) => column.links.length > 0);

  return {
    lang,
    home: siteHref(lang, "home"),
    nav,
    cta: { label: t.cta, href: siteHref(lang, "contact") },
    alt: siteAlt(key, tail),
    labels: t.labels,
    cursor: t.cursor,
    footer: { tagline: t.footer.tagline, columns, rights: t.footer.rights },
  };
}
