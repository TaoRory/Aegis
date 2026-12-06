import type { Metadata } from "next";

import { SITE_PREVIEW, siteHref, siteLanguages, type RouteKey, type SiteLang } from "@/content/main/routes";

/**
 * Metadata của một trang bản 2.0, lấy địa chỉ từ bảng content/main/routes.ts.
 * - canonical là chính trang đó; hreflang (vi, en, x-default → tiếng Việt) chỉ có khi trang có cả hai ngôn ngữ.
 * - `tail`: phần đuôi sau địa chỉ của trang (ví dụ "/ten-bai"). `paired = false` khi phần đuôi không dùng chung giữa hai ngôn ngữ
 *   (bài blog: mỗi ngôn ngữ một slug) → chỉ canonical.
 * - Đang xem trước (SITE_BASE khác rỗng): noindex và không khai báo hreflang, để Google không biết tới bản nháp.
 */
export function mainMeta(title: string, description: string, lang: SiteLang, key: RouteKey, tail = "", paired = true): Metadata {
  const url = siteHref(lang, key, tail);
  const languages = paired && !SITE_PREVIEW ? siteLanguages(key, tail) : null;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url, ...(languages && { languages }) },
    openGraph: { title, description, url, locale: lang === "en" ? "en_US" : "vi_VN" },
    ...(SITE_PREVIEW && { robots: { index: false, follow: false } }),
  };
}
