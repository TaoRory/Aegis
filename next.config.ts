import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

/**
 * Bản xem trước aegisgrp.co/xem-truoc: một dự án Vercel riêng dựng với NEXT_PUBLIC_BASE_PATH=/xem-truoc (mọi trang mang noindex).
 * Website chính chuyển nguyên đường dẫn đó sang dự án ấy; đổi PREVIEW_ORIGIN nếu dự án đổi tên, gỡ hai luật khi không cần xem trước nữa.
 */
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const PREVIEW_ORIGIN = "https://aegis-xem-truoc.vercel.app";

/** Bản xem trước thứ hai, website 3.0: aegisgrp.co/xemtruoc1, dự án Vercel riêng dựng với NEXT_PUBLIC_BASE_PATH=/xemtruoc1 */
const PREVIEW_V3 = { path: "/xemtruoc1", origin: "https://aegis-xemtruoc1.vercel.app" };

/** Địa chỉ cũ của website chính → trang của bản 2.0. `[nguồn, đích]`, mọi luật là 308. */
function mainRedirects() {
  const table: [string, string][] = [
    // Bản xem trước /demo4 và bản /demo3 cũ
    ["/demo4/en", "/en"],
    ["/demo4/en/:path*", "/en/:path*"],
    ["/demo4", "/"],
    ["/demo4/:path*", "/:path*"],
    ["/demo3/vi", "/"],
    ["/demo3/vi/:path*", "/"],
    ["/demo3", "/en"],
    ["/demo3/:path*", "/en"],
    // Tiếng Việt cũ ở /vi
    ["/vi", "/"],
    ["/vi/contact", "/lien-he"],
    ["/vi/about", "/ve-aegis"],
    ["/vi/process", "/ve-aegis"],
    ["/vi/work", "/ve-aegis"],
    ["/vi/work/:slug", "/ve-aegis"],
    ["/vi/services", "/"],
    ["/vi/services/web", "/web-app"],
    ["/vi/services/growth", "/marketing-thue-ngoai"],
    ["/vi/services/social", "/marketing-thue-ngoai"],
    ["/vi/services/ai", "/"],
    ["/vi/plans", "/marketing-thue-ngoai"],
    // Blog chưa có bài nào: tạm về trang chủ, gỡ khi dựng blog
    ["/vi/blog", "/"],
    ["/vi/blog/:slug", "/"],
    // Tiếng Anh cũ ở gốc
    ["/contact", "/en/contact"],
    ["/about", "/en/about"],
    ["/process", "/en/about"],
    ["/work", "/en/about"],
    ["/work/:slug", "/en/about"],
    ["/services", "/en"],
    ["/services/web", "/en/web-app"],
    ["/services/growth", "/en/marketing-outsourcing"],
    ["/services/social", "/en/marketing-outsourcing"],
    ["/services/ai", "/en"],
    ["/plans", "/en/marketing-outsourcing"],
    ["/blog", "/en"],
    ["/blog/:slug", "/en"],
    // Địa chỉ ngắn của trang chính đời đầu
    ["/web", "/web-app"],
    ["/software", "/web-app"],
    ["/marketing", "/marketing-thue-ngoai"],
    ["/ai", "/"],
    ["/en/web", "/en/web-app"],
    ["/en/software", "/en/web-app"],
    ["/en/marketing", "/en/marketing-outsourcing"],
    ["/en/ai", "/en"],
    ["/en/templates", "/en"],
    ["/templates", "/en"],
    // Công cụ miễn phí: địa chỉ ghi trong đề xuất phễu (/free-tools…) về bản tiếng Việt; bản tiếng Anh ở /en/free-tools
    ["/free-tools", "/cong-cu"],
    ["/free-tools/seo-audit", "/cong-cu/kiem-tra-website"],
    ["/free-tools/technology-check", "/cong-cu/kiem-tra-cong-nghe"],
    ["/free-tools/team-cost", "/cong-cu/chi-phi-doi-marketing"],
    ["/free-tools/marketing-growth", "/cong-cu/ke-hoach-marketing"],
  ];
  return table.map(([source, destination]) => ({ source, destination, permanent: true }));
}

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  ...(BASE_PATH && { basePath: BASE_PATH }),
  images: {
    formats: ["image/avif", "image/webp"],
  },
  async headers() {
    const noindex = BASE_PATH ? [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] : [];
    return [{ source: "/(.*)", headers: [...securityHeaders, ...noindex] }];
  },
  // Factory song ngữ, hai bản: tiếng Việt ở /factory/... và /web/factory/... (rewrite nội bộ sang /vi/...), tiếng Anh ở /en/...
  async rewrites() {
    return [
      { source: "/factory", destination: "/vi/factory" },
      { source: "/factory/:path*", destination: "/vi/factory/:path*" },
      { source: "/web/factory", destination: "/vi/web/factory" },
      { source: "/web/factory/:path*", destination: "/vi/web/factory/:path*" },
      ...(BASE_PATH
        ? []
        : [
            { source: "/xem-truoc", destination: `${PREVIEW_ORIGIN}/xem-truoc` },
            { source: "/xem-truoc/:path*", destination: `${PREVIEW_ORIGIN}/xem-truoc/:path*` },
            { source: PREVIEW_V3.path, destination: `${PREVIEW_V3.origin}${PREVIEW_V3.path}` },
            { source: `${PREVIEW_V3.path}/:path*`, destination: `${PREVIEW_V3.origin}${PREVIEW_V3.path}/:path*` },
          ]),
    ];
  },
  async redirects() {
    return [
      // Website chính bản 2.0 (lên gốc 2026-12-08): tiếng Việt ở gốc, tiếng Anh ở /en. Bảng địa chỉ: src/content/main/routes.ts.
      // Địa chỉ của bản trước (tiếng Anh ở gốc, tiếng Việt ở /vi) → trang tương ứng, mỗi địa chỉ nhảy MỘT lần.
      // Không dùng luật bắt cả /vi/:path* vì /vi/factory là khu khác. Khi dựng trang mới (blog, đào tạo…) nhớ gỡ luật đang che nó;
      // tests/redirects.test.ts báo lỗi nếu một luật che trang đang sống.
      ...mainRedirects(),
      // Thư viện mẫu: trang danh mục không còn (từng mẫu vẫn ở /mau-giao-dien/<mẫu>)
      { source: "/mau-giao-dien", destination: "/", permanent: true },
      // Địa chỉ nội bộ không công khai: /vi/factory/... về /factory/...
      { source: "/vi/factory", destination: "/factory", permanent: true },
      { source: "/vi/factory/:path*", destination: "/factory/:path*", permanent: true },
      { source: "/vi/web/factory", destination: "/web/factory", permanent: true },
      { source: "/vi/web/factory/:path*", destination: "/web/factory/:path*", permanent: true },
      // Bản trung tính (/factory) không có khu Dự án và Studio mẫu: các địa chỉ đó nay nằm ở bản web (/web/factory)
      ...["", "/en"].flatMap((lang) => [
        { source: `${lang}/factory/work`, destination: `${lang}/web/factory/work`, permanent: true },
        { source: `${lang}/factory/work/:slug`, destination: `${lang}/web/factory/work/:slug`, permanent: true },
        { source: `${lang}/factory/studio`, destination: `${lang}/web/factory/studio`, permanent: true },
      ]),
      // Địa chỉ cũ (bố cục 7 phòng) chuyển sang cấu trúc mới, cả hai ngôn ngữ
      ...["", "/en"].flatMap((lang) => [
        { source: `${lang}/factory/trung-bay`, destination: `${lang}/web/factory/work`, permanent: true },
        { source: `${lang}/factory/trung-bay/:slug`, destination: `${lang}/web/factory/work/:slug`, permanent: true },
        { source: `${lang}/factory/thi-nghiem`, destination: `${lang}/web/factory/studio`, permanent: true },
        { source: `${lang}/factory/thi-nghiem/:id`, destination: `${lang}/web/factory/studio`, permanent: true },
        { source: `${lang}/factory/studio/lab/:id`, destination: `${lang}/web/factory/studio`, permanent: true },
        { source: `${lang}/factory/mau-giao-dien`, destination: `${lang}/web/factory/studio`, permanent: true },
        { source: `${lang}/factory/nhat-ky`, destination: `${lang}/web/factory/studio`, permanent: true },
        { source: `${lang}/factory/dich-vu`, destination: `${lang}/factory/services`, permanent: true },
        { source: `${lang}/factory/ve-aegis`, destination: `${lang}/factory/about`, permanent: true },
        { source: `${lang}/factory/lien-he`, destination: `${lang}/factory/contact`, permanent: true },
      ]),
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
