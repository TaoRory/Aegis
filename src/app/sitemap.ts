import type { MetadataRoute } from "next";

import { siteConfig } from "@/config/site";
import { SITE_PREVIEW, siteLanguages, siteStaticPaths } from "@/content/main/routes";
import { SITE_LIVE } from "@/content/main/shell";

/**
 * Sitemap của website chính (bản 2.0: tiếng Việt ở gốc, tiếng Anh ở /en). Lấy từ bảng địa chỉ src/content/main/routes.ts,
 * chỉ gồm trang đang sống (SITE_LIVE); mỗi ngôn ngữ một mục, kèm hreflang vi / en / x-default (→ tiếng Việt) khi trang có cả hai.
 * Chỉ có nội dung khi biết tên miền (siteConfig.url) và website không ở chế độ xem trước.
 * Các bản demo cũ, thư viện mẫu và Factory không đưa vào.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteConfig.url;
  if (!base || SITE_PREVIEW) return [];
  const abs = (path: string) => `${base}${path === "/" ? "" : path}`;
  return siteStaticPaths()
    .filter(({ key }) => SITE_LIVE.includes(key))
    .map(({ key, href }) => {
      const languages = siteLanguages(key);
      return {
        url: abs(href),
        changeFrequency: "monthly" as const,
        priority: key === "home" ? 1 : 0.8,
        ...(languages && { alternates: { languages: Object.fromEntries(Object.entries(languages).map(([lang, path]) => [lang, abs(path)])) } }),
      };
    });
}
