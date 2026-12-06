import { d2PlanLayers, d2Projects, d2ServiceLayer, d2Stages, getD2, type D2Dict, type D2Lang } from "@/content/demo2";
import type { Chrome } from "@/content/main/chrome";

import about from "./about";
import hero from "./hero";
import home from "./home";
import plans from "./plans";
import process from "./process";
import services from "./services";
import shell from "./shell";
import work from "./work";

/**
 * Nội dung bản thiết kế /demo3: bản nâng cấp chuyển động của /demo2 (cùng định vị, cùng nội dung, cùng blog).
 * - Chữ dùng chung lấy nguyên từ src/content/demo2.ts (getD2) để hai bản không lệch nhau.
 * - Chữ chỉ /demo3 mới có nằm trong các file cùng thư mục, mỗi khu vực một file, gộp vào `t.x.<khu vực>`.
 * - Đường dẫn: /demo3 (tiếng Anh) và /demo3/vi (tiếng Việt).
 */
export type { D2LayerId as D3LayerId, D2Lang as D3Lang, D2Plan as D3Plan, D2PlanId as D3PlanId, D2Service as D3Service, D2ServiceId as D3ServiceId } from "@/content/demo2";

/** Website chính (trước là bản /demo3): tiếng Anh ở gốc, tiếng Việt ở /vi */
export const D3_BASE = "";
export const d3Home = (lang: D2Lang) => (lang === "en" ? "/" : "/vi");
/** Đường dẫn theo ngôn ngữ; `path` bắt đầu bằng "/" hoặc rỗng (trang chủ) */
export const d3Href = (lang: D2Lang, path = "") => (lang === "en" ? path || "/" : `/vi${path}`);
export const d3Contact = (lang: D2Lang) => d3Href(lang, "/contact");

export const d3PlanLayers = d2PlanLayers;
export const d3ServiceLayer = d2ServiceLayer;
export const d3Stages = d2Stages;
export const d3Projects = d2Projects;

const extra = (lang: D2Lang) => ({
  shell: shell[lang],
  hero: hero[lang],
  home: home[lang],
  services: services[lang],
  plans: plans[lang],
  work: work[lang],
  process: process[lang],
  about: about[lang],
});

export type D3Extra = ReturnType<typeof extra>;
export type D3Dict = D2Dict & { x: D3Extra };

const dicts: Record<D2Lang, D3Dict> = { en: { ...getD2("en"), x: extra("en") }, vi: { ...getD2("vi"), x: extra("vi") } };
export const getD3 = (lang: D2Lang) => dicts[lang];

/**
 * Khung (header, footer, con trỏ) của các trang CŨ, dựng từ từ điển demo3. Trang bản 2.0 dùng `mainChrome` ở content/main.
 * Không có `alt`: header tự suy cặp ngôn ngữ từ đường dẫn (/x ↔ /vi/x). Xoá cùng các trang cũ khi bản 2.0 lên gốc.
 */
export const legacyChrome = (t: D3Dict): Chrome => ({
  lang: t.lang,
  home: d3Href(t.lang),
  nav: t.nav.map((item) => ({
    key: item.path,
    label: item.label,
    href: d3Href(t.lang, item.path),
    ...(item.path === "/services" && {
      sub: t.services.items.map((service) => ({ label: service.name, line: service.line, href: d3Href(t.lang, `/services/${service.id}`) })),
    }),
  })),
  cta: { label: t.cta, href: d3Contact(t.lang) },
  labels: { skip: t.chrome.skip, home: t.chrome.home, nav: t.chrome.nav, lang: t.chrome.langLabel, menu: t.chrome.menu, close: t.chrome.close },
  cursor: shell[t.lang].cursor,
  footer: {
    tagline: t.footer.tagline,
    columns: [
      { title: t.footer.services, links: t.services.items.map((service) => ({ label: service.name, href: d3Href(t.lang, `/services/${service.id}`) })) },
      { title: t.footer.company, links: t.nav.slice(1).map((item) => ({ label: item.label, href: d3Href(t.lang, item.path) })) },
      { title: t.footer.other, links: [{ label: t.cta, href: d3Contact(t.lang) }] },
    ],
    rights: t.footer.rights,
  },
});
