import { describe, expect, it } from "vitest";

import nextConfig from "../next.config";
import { siteStaticPaths, SITE_PREVIEW } from "@/content/main/routes";
import { SITE_LIVE } from "@/content/main/shell";

type Rule = { source: string; destination: string; permanent?: boolean };

/** So một đường dẫn cụ thể với `source` của Next (hỗ trợ :param và :param*) */
function matches(source: string, path: string) {
  const want = source.split("/").filter(Boolean);
  const have = path.split("/").filter(Boolean);
  for (let i = 0; i < want.length; i += 1) {
    const part = want[i];
    if (part.startsWith(":") && part.endsWith("*")) return true; // phần còn lại, kể cả rỗng
    if (i >= have.length) return false;
    if (!part.startsWith(":") && part !== have[i]) return false;
  }
  return want.length === have.length;
}

describe("bảng chuyển hướng (next.config.ts)", async () => {
  const rules = ((await nextConfig.redirects?.()) ?? []) as Rule[];
  /** Luật có đích cố định (không chứa tham số) mới kiểm được chuỗi */
  const fixed = rules.filter((rule) => !rule.destination.includes(":") && rule.destination.startsWith("/"));

  it("có luật chuyển hướng", () => {
    expect(rules.length).toBeGreaterThan(0);
  });

  it("chuyển hướng là vĩnh viễn (308)", () => {
    for (const rule of rules) expect(rule.permanent, rule.source).toBe(true);
  });

  it("không nối chuỗi: đích của một luật không lại bị luật khác chuyển tiếp", () => {
    for (const rule of fixed) {
      const next = rules.find((other) => matches(other.source, rule.destination));
      expect(next?.source, `${rule.source} → ${rule.destination} → ?`).toBeUndefined();
    }
  });

  it("không luật nào tự trỏ về chính nó", () => {
    for (const rule of fixed) expect(matches(rule.source, rule.destination), rule.source).toBe(false);
  });

  // Chỉ xét trang ĐANG SỐNG (SITE_LIVE): trang chưa dựng (blog, đào tạo…) có thể tạm bị chuyển hướng; dựng xong thì thêm vào
  // SITE_LIVE và bài này buộc gỡ luật đang che nó. Lúc xem trước (SITE_BASE khác rỗng) các trang chưa ở địa chỉ thật nên bỏ qua.
  it.skipIf(SITE_PREVIEW)("không luật nào che một trang đang sống của website chính", () => {
    const live = siteStaticPaths().filter(({ key }) => SITE_LIVE.includes(key));
    expect(live.length).toBeGreaterThan(5);
    for (const { href } of live) {
      const hit = rules.find((rule) => matches(rule.source, href));
      expect(hit?.source, href).toBeUndefined();
    }
  });
});
