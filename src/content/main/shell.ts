import type { Chrome, ChromeNavItem } from "./chrome";
import { siteAlt, siteHref, type RouteKey, type SiteLang } from "./routes";

/**
 * Chữ của "khung" bản 2.0 (header, footer, con trỏ) và hàm dựng khung cho từng trang.
 *
 * `SITE_LIVE`: những trang ĐÃ dựng xong ở bản xem trước. Menu và chân trang chỉ hiện mục nằm trong danh sách này,
 * để bản xem trước không có liên kết chết. Dựng xong trang nào thì thêm khoá của trang đó vào đây.
 * "tools" và "n8n" chỉ thêm khi kho workflow đã đủ template được kiểm thử (xem master plan, mục 4.1).
 * Chủ dự án (2026-12-05): tạm ẨN Đào tạo AI vì chưa có sản phẩm; đưa "Web app · tài sản số" và Marketing lên trước.
 * "training", "seminar", "automation" vì vậy chưa nằm trong danh sách; trang của chúng cũng chưa dựng.
 */
export const SITE_LIVE: readonly RouteKey[] = ["home", "webapp", "marketing", "about", "contact"];

const isLive = (key: RouteKey) => SITE_LIVE.includes(key);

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
    nav: { webapp: "Web app", marketing: "Marketing", training: "Đào tạo AI", automation: "Tự động hoá", tools: "Công cụ", blog: "Blog", about: "Về Aegis" },
    cta: "Nhận tư vấn",
    labels: { skip: "Bỏ qua đến nội dung chính", home: "Aegis, trang chủ", nav: "Điều hướng chính", lang: "Ngôn ngữ", menu: "Menu", close: "Đóng" },
    cursor: { view: "Xem", drag: "Kéo", open: "Mở", read: "Đọc" },
    footer: { tagline: "Stands behind every stage of your business growth.", products: "Sản phẩm", company: "Công ty", other: "Khác", rights: "© Aegis" },
    pages: { webapp: "Web app và phần mềm làm riêng", marketing: "Marketing thuê ngoài", training: "Đào tạo AI", automation: "Tự động hoá", seminar: "Seminar", contact: "Liên hệ", privacy: "Chính sách bảo mật" },
  },
  en: {
    nav: { webapp: "Web apps", marketing: "Marketing", training: "AI training", automation: "Automation", blog: "Blog", about: "About" },
    cta: "Talk to us",
    labels: { skip: "Skip to main content", home: "Aegis, home", nav: "Main navigation", lang: "Language", menu: "Menu", close: "Close" },
    cursor: { view: "View", drag: "Drag", open: "Open", read: "Read" },
    footer: { tagline: "Stands behind every stage of your business growth.", products: "Products", company: "Company", other: "Other", rights: "© Aegis" },
    pages: { webapp: "Web apps & custom software", marketing: "Marketing outsourcing", training: "AI training", automation: "Automation", contact: "Contact", privacy: "Privacy policy" },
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
