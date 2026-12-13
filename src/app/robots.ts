import type { MetadataRoute } from "next";

import { siteConfig } from "@/config/site";
import { siteHref } from "@/content/main/routes";

export default function robots(): MetadataRoute.Robots {
  return {
    // Trang báo cáo riêng của khách (liên kết gửi qua email) không dành cho máy tìm kiếm; trang cũng mang noindex
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", `${siteHref("vi", "report")}/`, `${siteHref("en", "report")}/`] },
    ...(siteConfig.url && { sitemap: `${siteConfig.url}/sitemap.xml` }),
  };
}
