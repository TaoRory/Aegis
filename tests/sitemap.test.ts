import { describe, expect, it, vi } from "vitest";

// Sitemap chỉ có nội dung khi biết tên miền: đặt biến môi trường trước khi nạp module
describe("sitemap website chính", () => {
  it("gồm đúng các trang đang sống, mỗi trang có hreflang vi / en / x-default", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://example.test");
    // "Kiểm tra website" chỉ mở khi máy chủ có cổng công cụ SEO: bài này kiểm trạng thái chưa cấu hình
    vi.stubEnv("SEO_TOOL_URL", "");
    vi.stubEnv("SEO_TOOL_TOKEN", "");
    vi.resetModules();
    const { default: sitemap } = await import("@/app/sitemap");
    const entries = sitemap();
    const urls = entries.map((entry) => entry.url).sort();
    expect(urls).toEqual(
      [
        "https://example.test",
        "https://example.test/en",
        "https://example.test/web-app",
        "https://example.test/en/web-app",
        "https://example.test/marketing-thue-ngoai",
        "https://example.test/en/marketing-outsourcing",
        "https://example.test/ve-aegis",
        "https://example.test/en/about",
        "https://example.test/lien-he",
        "https://example.test/en/contact",
        "https://example.test/chinh-sach-bao-mat",
        "https://example.test/en/privacy",
        "https://example.test/cong-cu",
        "https://example.test/en/free-tools",
        "https://example.test/cong-cu/kiem-tra-cong-nghe",
        "https://example.test/en/free-tools/technology-check",
      ].sort(),
    );
    for (const entry of entries) {
      expect(Object.keys(entry.alternates?.languages ?? {}).sort()).toEqual(["en", "vi", "x-default"]);
    }
    vi.unstubAllEnvs();
  });

  it("có cổng công cụ SEO thì thêm trang Kiểm tra website ở cả hai ngôn ngữ", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://example.test");
    vi.stubEnv("SEO_TOOL_URL", "https://seo.example.test");
    vi.stubEnv("SEO_TOOL_TOKEN", "khoa-thu");
    vi.resetModules();
    const { default: sitemap } = await import("@/app/sitemap");
    const urls = sitemap().map((entry) => entry.url);
    expect(urls).toContain("https://example.test/cong-cu/kiem-tra-website");
    expect(urls).toContain("https://example.test/en/free-tools/seo-audit");
    vi.unstubAllEnvs();
  });
});
