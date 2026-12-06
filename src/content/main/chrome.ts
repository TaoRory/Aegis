import type { SiteLang } from "./routes";

/**
 * "Khung" của một trang: mọi thứ header, footer và con trỏ cần, đã có sẵn địa chỉ.
 * D3Shell / D3Header chỉ đọc khung này, không tự suy địa chỉ từ ngôn ngữ nữa
 * (hai ngôn ngữ của bản 2.0 có slug khác nhau: /dao-tao-ai và /en/ai-training).
 * Chỉ chứa chuỗi và mảng: truyền được từ Server Component sang Client Component.
 */
export type ChromeLink = { label: string; href: string };

export type ChromeNavItem = ChromeLink & {
  /** Khoá ổn định của mục (dùng cho viên chỉ mục và `data-path`) */
  key: string;
  /** Danh sách thả xuống (chỉ menu Dịch vụ của các trang cũ còn dùng) */
  sub?: (ChromeLink & { line?: string })[];
};

export type Chrome = {
  lang: SiteLang;
  home: string;
  nav: ChromeNavItem[];
  cta: ChromeLink;
  /** Địa chỉ của chính trang này ở từng ngôn ngữ. Bỏ trống: header tự suy từ đường dẫn theo kiểu cũ (/x ↔ /vi/x). */
  alt?: Record<SiteLang, string>;
  labels: { skip: string; home: string; nav: string; lang: string; menu: string; close: string };
  cursor: { view: string; drag: string; open: string; read: string };
  footer: { tagline: string; columns: { title: string; links: ChromeLink[] }[]; rights: string };
};
