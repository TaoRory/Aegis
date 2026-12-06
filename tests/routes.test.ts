import { describe, expect, it } from "vitest";

import { hasRoute, SITE_BASE, SITE_ROUTES, siteAlt, siteHref, siteLanguages, siteStaticPaths, type RouteKey } from "@/content/main/routes";

const keys = Object.keys(SITE_ROUTES) as RouteKey[];

describe("bảng địa chỉ bản 2.0", () => {
  it("trang chủ: tiếng Việt ở gốc, tiếng Anh ở /en", () => {
    expect(siteHref("vi", "home")).toBe(SITE_BASE || "/");
    expect(siteHref("en", "home")).toBe(`${SITE_BASE}/en`);
  });

  it("mọi địa chỉ bắt đầu bằng / và không kết thúc bằng /", () => {
    for (const { href } of siteStaticPaths()) {
      expect(href.startsWith("/")).toBe(true);
      if (href !== "/") expect(href.endsWith("/")).toBe(false);
    }
  });

  it("không có hai trang trùng địa chỉ", () => {
    const hrefs = siteStaticPaths().map((entry) => entry.href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
  });

  it("slug tiếng Việt không dấu, chỉ chữ thường, số và gạch nối", () => {
    for (const key of keys) {
      for (const path of Object.values(SITE_ROUTES[key])) {
        if (path) expect(path).toMatch(/^(\/[a-z0-9-]+)+$/);
      }
    }
  });

  it("trang chỉ có tiếng Việt: nút EN về trang chủ tiếng Anh, không khai báo hreflang", () => {
    for (const key of keys.filter((k) => !hasRoute("en", k))) {
      expect(siteHref("en", key)).toBe(siteHref("en", "home"));
      expect(siteAlt(key, "/abc").en).toBe(siteHref("en", "home"));
      expect(siteLanguages(key)).toBeNull();
    }
  });

  it("trang có hai ngôn ngữ: hreflang đủ vi, en, x-default (tiếng Việt)", () => {
    for (const key of keys.filter((k) => hasRoute("en", k))) {
      const langs = siteLanguages(key);
      expect(langs).toEqual({ vi: siteHref("vi", key), en: siteHref("en", key), "x-default": siteHref("vi", key) });
    }
  });

  it("phần đuôi được nối vào cả hai ngôn ngữ", () => {
    expect(siteHref("vi", "blog", "/bai-viet")).toBe(`${SITE_BASE}/blog/bai-viet`);
    expect(siteHref("en", "blog", "/a-post")).toBe(`${SITE_BASE}/en/blog/a-post`);
  });
});
