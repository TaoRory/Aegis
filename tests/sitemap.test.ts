import { describe, expect, it, vi } from "vitest";

// Sitemap chỉ có nội dung khi biết tên miền: đặt biến môi trường trước khi nạp module
describe("sitemap website chính", () => {
  it("gồm đúng các trang đang sống, mỗi trang có hreflang vi / en / x-default", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://example.test");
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
      ].sort(),
    );
    for (const entry of entries) {
      expect(Object.keys(entry.alternates?.languages ?? {}).sort()).toEqual(["en", "vi", "x-default"]);
    }
    vi.unstubAllEnvs();
  });
});
