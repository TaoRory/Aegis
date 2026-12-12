import { describe, expect, it } from "vitest";

import nextConfig from "../next.config";
import { seoCopy } from "@/content/main/tools/seo";
import { techCopy } from "@/content/main/tools/technology";
import { hubCopy, TOOL_IDS, TOOL_ROUTE } from "@/content/main/tools/hub";
import { SITE_ROUTES } from "@/content/main/routes";
import { emailPayload, slackPayload } from "@/lib/leads/format";
import { normalizeBooking, toolToLead, validateBooking } from "@/lib/tools/booking";
import { SEO_CHECK_IDS, SEO_CHECKS, SEO_GROUP_WEIGHT, seoEvidence, summarizeSeo, type SeoCheckId } from "@/lib/tools/seo/score";
import { readToolResult, type SeoToolResult } from "@/lib/tools/seo/types";
import { normalizeTargetUrl } from "@/lib/tools/seo/url";
import { estimateHours, scoreTech, TECH_GROUPS, TECH_QUESTION_IDS, techBand, type TechAnswers } from "@/lib/tools/technology";

/* ------------------------------------------------------------------ Kiểm tra công nghệ */
const allAnswers = (value: 0 | 1 | 2): TechAnswers => Object.fromEntries(TECH_QUESTION_IDS.map((id) => [id, value]));

describe("kiểm tra công nghệ: quy đổi giờ công", () => {
  it("ví dụ của đề xuất: 80 báo cáo × 15 phút = 20 giờ; tự động 60%, kiểm tra 2 giờ → 10 giờ; 75.000 mỗi giờ → 750.000", () => {
    const time = estimateHours([{ name: "Báo cáo", minutes: 15, times: 80, people: 1, ratio: 60 }], 2, 75_000);
    expect(time.current).toBe(20);
    expect(time.automatable).toBe(12);
    expect(time.saved).toBe(10);
    expect(time.value).toBe(750_000);
    expect(time.complete).toBe(true);
  });

  it("thời gian kiểm tra lớn hơn phần tự động → số âm, không làm tròn về 0", () => {
    const time = estimateHours([{ name: "A", minutes: 30, times: 4, people: 1, ratio: 50 }], 3);
    expect(time.current).toBe(2);
    expect(time.saved).toBe(-2);
    expect(time.value).toBeNull();
  });

  it("chưa nhập tỷ lệ tự động thì không ước tính giờ tiết kiệm (không có con số mặc định)", () => {
    const time = estimateHours([{ name: "A", minutes: 60, times: 10, people: 2, ratio: null }], 0, 100);
    expect(time.current).toBe(20);
    expect(time.saved).toBeNull();
    expect(time.value).toBeNull();
    expect(time.complete).toBe(false);
  });

  it("chỉ tính tối đa ba việc, bỏ việc không có số", () => {
    const task = { name: "A", minutes: 60, times: 1, people: 1, ratio: 100 };
    expect(estimateHours([task, task, task, task], 0).current).toBe(3);
    expect(estimateHours([{ ...task, minutes: 0 }], 0).current).toBe(0);
  });
});

describe("kiểm tra công nghệ: điểm sẵn sàng", () => {
  it("trọng số năm nhóm cộng lại bằng 100 và mọi câu thuộc đúng một nhóm", () => {
    const groups = Object.values(TECH_GROUPS);
    expect(groups.reduce((sum, group) => sum + group.weight, 0)).toBe(100);
    expect(groups.flatMap((group) => group.questions).sort()).toEqual([...TECH_QUESTION_IDS].sort());
  });

  it("tất cả điểm tối đa → 100; tất cả điểm 0 → 0; tất cả điểm giữa → 50", () => {
    expect(scoreTech(allAnswers(2)).score).toBe(100);
    expect(scoreTech(allAnswers(0)).score).toBe(0);
    expect(scoreTech(allAnswers(1)).score).toBe(50);
  });

  it("tính tay: hiệu suất 0 và 2, còn lại tối đa → 87,5 làm tròn 88", () => {
    const result = scoreTech({ ...allAnswers(2), q06: 0 });
    expect(result.score).toBe(88);
    expect(result.groups.find((group) => group.id === "efficiency")?.score).toBe(50);
    expect(result.weakest[0]).toEqual({ id: "q06", points: 0 });
  });

  it("độ phủ dưới 70% thì không ra điểm tổng, chỉ còn điểm nhóm đã trả lời", () => {
    // Chỉ trả lời nhóm hiệu suất (25) và dữ liệu (20) = 45% trọng số
    const result = scoreTech({ q06: 2, q07: 2, q08: 2, q09: "unknown", q10: "unknown", q11: "unknown", q12: "unknown", q13: "unknown", q14: "unknown" });
    expect(result.coverage).toBeCloseTo(0.45);
    expect(result.score).toBeNull();
    expect(result.band).toBeNull();
    expect(result.groups.find((group) => group.id === "data")?.score).toBe(100);
  });

  it("câu không áp dụng bị loại khỏi mẫu trước khi chia trọng số của nhóm", () => {
    // Nhóm kiểm soát (20): q11 không áp dụng → q12 mang cả 20 điểm
    const result = scoreTech({ ...allAnswers(2), q11: "na", q12: 0 });
    expect(result.coverage).toBe(1);
    expect(result.score).toBe(80);
    expect(result.groups.find((group) => group.id === "control")).toMatchObject({ score: 0, answered: 1, applicable: 1 });
  });

  it("“Chưa biết” tính vào phần thiếu dữ liệu, không tính là 0 điểm", () => {
    const result = scoreTech({ ...allAnswers(2), q08: "unknown" });
    expect(result.coverage).toBeCloseTo(0.8);
    expect(result.score).toBe(100);
  });

  it("ba khoảng đọc điểm: dưới 50, 50 đến dưới 75, từ 75", () => {
    expect([techBand(49), techBand(50), techBand(74), techBand(75)]).toEqual(["low", "mid", "mid", "high"]);
  });

  it("mỗi câu có chữ ở cả hai ngôn ngữ và lựa chọn đủ ba mức điểm", () => {
    for (const lang of ["vi", "en"] as const) {
      for (const id of TECH_QUESTION_IDS) {
        const values = techCopy[lang].questions[id].options.map((option) => option.value);
        expect(values.slice(0, 3), `${lang} ${id}`).toEqual([0, 1, 2]);
      }
    }
  });
});

/* ------------------------------------------------------------------ Kiểm tra website */
function toolResult(triggered: SeoCheckId[] = [], options: { ran?: (id: SeoCheckId) => boolean; status?: SeoToolResult["status"]; reason?: string | null; jsShell?: boolean } = {}): SeoToolResult {
  return {
    version: "public-check-v1",
    checkedAt: "2026-12-12T03:00:00.000Z",
    status: options.status ?? "ok",
    reason: options.reason ?? null,
    page: { requestedUrl: "https://example.test/", finalUrl: "https://example.test/", httpStatus: 200, ms: 320, bytes: 40_000, title: "Trang mẫu", metaDescription: null, h1: ["Trang mẫu"], jsShell: options.jsShell ?? false },
    links: { internalTotal: 20, sampled: 15 },
    checks: SEO_CHECK_IDS.map((id) => {
      const ran = options.ran ? options.ran(id) : true;
      return { id, ran, triggered: ran && triggered.includes(id), details: null };
    }),
  };
}

describe("kiểm tra website: chấm điểm", () => {
  it("bốn nhóm cộng lại bằng 100", () => {
    expect(Object.values(SEO_GROUP_WEIGHT).reduce((sum, weight) => sum + weight, 0)).toBe(100);
  });

  it("mỗi phép kiểm có tên, lý do và cách xử lý ở cả hai ngôn ngữ", () => {
    for (const lang of ["vi", "en"] as const) {
      expect(Object.keys(seoCopy[lang].checks).sort()).toEqual([...SEO_CHECK_IDS].sort());
      for (const id of SEO_CHECK_IDS) {
        const text = seoCopy[lang].checks[id];
        expect(text.name && text.why && text.fix, `${lang} ${id}`).toBeTruthy();
      }
    }
  });

  it("trang đạt hết: 100 điểm, độ phủ 100%, không có phát hiện nào", () => {
    const summary = summarizeSeo(toolResult());
    expect(summary).toMatchObject({ score: 100, coverage: 1, findings: [], unmeasured: [] });
    expect(summary.passed).toBe(SEO_CHECK_IDS.filter((id) => SEO_CHECKS[id].level !== "note").length);
  });

  it("tính tay: thiếu title (nội dung 8/9) và thiếu sitemap (tìm thấy 10/11) → 94; lưu ý không tính điểm", () => {
    const summary = summarizeSeo(toolResult(["og_missing", "sitemap_missing", "title_missing"]));
    // 35 × 10/11 + 25 × 8/9 + 20 + 20 = 94,04
    expect(summary.score).toBe(94);
    expect(summary.groups.map((group) => group.score)).toEqual([91, 89, 100, 100]);
    // Thứ tự việc nên làm: lỗi trước cảnh báo, cảnh báo trước lưu ý
    expect(summary.findings.map((finding) => finding.id)).toEqual(["title_missing", "sitemap_missing", "og_missing"]);
    expect(summary.passed).toBe(28);
  });

  it("phép kiểm chặn việc được tìm thấy đứng đầu danh sách", () => {
    const summary = summarizeSeo(toolResult(["meta_desc_missing", "noindex_page", "https_missing"]));
    expect(summary.findings[0].id).toBe("noindex_page");
  });

  it("trang không đọc được: không chấm điểm (không phải 0 điểm)", () => {
    const summary = summarizeSeo(toolResult(["http_4xx"], { status: "unreadable", reason: "http_error", ran: (id) => id === "http_4xx" || id === "http_5xx" }));
    expect(summary.score).toBeNull();
    expect(summary.status).toBe("unreadable");
    expect(summary.findings.map((finding) => finding.id)).toEqual(["http_4xx"]);
  });

  it("độ phủ dưới 70% thì không ra điểm tổng", () => {
    const summary = summarizeSeo(toolResult([], { ran: (id) => SEO_CHECKS[id].group === "find" }));
    expect(summary.coverage).toBe(0.35);
    expect(summary.score).toBeNull();
    expect(summary.groups[0].score).toBe(100);
  });

  it("trang dựng bằng JavaScript: phép kiểm cần thân trang coi như chưa đo, kể cả khi công cụ báo có lỗi", () => {
    const summary = summarizeSeo(toolResult(["h1_missing", "thin_content"], { status: "partial", reason: "js_shell", jsShell: true }));
    expect(summary.findings).toEqual([]);
    expect(summary.unmeasured).toEqual(expect.arrayContaining(["h1_missing", "thin_content", "broken_internal_link"]));
    // 35 + 25 × 5/9 + 20 × 2/5 + 20 = 76,9% trọng số
    expect(summary.coverage).toBe(0.77);
    expect(summary.score).toBe(100);
  });

  it("mã phép kiểm lạ bị bỏ qua, mã thiếu coi là chưa đo", () => {
    const result = toolResult();
    result.checks = [...result.checks.filter((check) => check.id !== "title_missing"), { id: "phep_kiem_la", ran: true, triggered: true, details: null }];
    const summary = summarizeSeo(result);
    expect(summary.findings).toEqual([]);
    expect(summary.unmeasured).toEqual(["title_missing"]);
  });

  it("bằng chứng: chỉ giữ trường đã biết, cắt danh sách dài, không đưa dữ liệu lạ xuống trình duyệt", () => {
    const evidence = seoEvidence({ status: 404, examples: ["a", "b", "c", "d", "e", "f", "g"], broken: [{ href: "/x", status: 404 }], ogImage: false, ogTitle: true, secret: "khong-duoc-lo" });
    expect(evidence).toEqual([
      { key: "status", value: "404" },
      { key: "examples", value: ["a", "b", "c", "d", "e", "f"] },
      { key: "ogImage", value: "" },
      { key: "broken", value: ["/x (404)"] },
    ]);
  });
});

describe("kiểm tra website: đọc trả lời của công cụ", () => {
  it("nhận đúng hợp đồng public-check-v1, từ chối phiên bản khác hoặc dữ liệu thiếu", () => {
    expect(readToolResult(toolResult())?.checks.length).toBe(SEO_CHECK_IDS.length);
    expect(readToolResult({ ...toolResult(), version: "public-check-v2" })).toBeNull();
    expect(readToolResult({ ...toolResult(), status: "done" })).toBeNull();
    expect(readToolResult({ version: "public-check-v1", status: "ok" })).toBeNull();
    expect(readToolResult(null)).toBeNull();
  });

  it("phép kiểm chưa chạy thì không bao giờ tính là có lỗi", () => {
    const read = readToolResult({ ...toolResult(), checks: [{ id: "title_missing", ran: false, triggered: true, details: null }] });
    expect(read?.checks[0]).toMatchObject({ ran: false, triggered: false });
  });
});

describe("kiểm tra website: địa chỉ khách nhập", () => {
  it("thêm https:// khi thiếu, bỏ phần sau dấu #", () => {
    expect(normalizeTargetUrl(" tencongty.vn/san-pham#gia ")).toEqual({ ok: true, url: "https://tencongty.vn/san-pham", host: "tencongty.vn" });
    expect(normalizeTargetUrl("http://Example.COM")).toMatchObject({ ok: true, host: "example.com" });
  });

  it("từ chối địa chỉ không phải trang công khai", () => {
    for (const bad of ["", "ftp://example.com", "javascript:alert(1)", "http://localhost", "http://db", "http://127.0.0.1", "http://[::1]/", "http://10.0.0.5/admin", "https://user:pass@example.com", "https://example.com:8080", "http://may.local", "http://dich-vu.internal/x", "a b.com", 42, null]) {
      expect(normalizeTargetUrl(bad), String(bad)).toEqual({ ok: false });
    }
  });
});

/* ------------------------------------------------------------------ Yêu cầu đặt lịch */
const source = { path: "/cong-cu/kiem-tra-cong-nghe", utm: {} };

describe("yêu cầu đặt lịch từ công cụ", () => {
  it("thiếu họ tên hoặc liên hệ sai dạng thì báo lỗi theo ngôn ngữ của khách", () => {
    const errors = validateBooking(normalizeBooking({ tool: "tech", name: "", contact: "abc" }), "en");
    expect(Object.keys(errors).sort()).toEqual(["contact", "name"]);
    expect(validateBooking(normalizeBooking({ tool: "khac", name: "Nguyễn An", contact: "an@example.com" }))).toHaveProperty("tool");
    expect(validateBooking(normalizeBooking({ tool: "seo", name: "Nguyễn An", contact: "0901234567", slot: "x".repeat(300) }))).toHaveProperty("slot");
  });

  it("kiểm tra công nghệ: máy chủ tự chấm lại điểm từ câu trả lời, không tin điểm trình duyệt gửi", () => {
    const booking = normalizeBooking({
      tool: "tech",
      name: "Nguyễn An",
      contact: "an@example.com",
      slot: "Sáng thứ Ba",
      timezone: "Asia/Ho_Chi_Minh",
      tech: { score: 100, industry: "Bán lẻ", size: 1, goal: 0, answers: { ...allAnswers(1), q99: 2 }, tasks: [{ name: "Báo cáo", minutes: 15, times: 80, people: 1, ratio: 60 }], reviewHours: 2 },
    });
    expect(validateBooking(booking)).toEqual({});
    const lead = toolToLead(booking, { id: "id-1", lang: "vi", source });
    expect(lead).toMatchObject({ kind: "tool", topic: "Kiểm tra công nghệ", name: "Nguyễn An", contact: "an@example.com" });
    const details = Object.fromEntries(lead.details);
    expect(details["Điểm sẵn sàng"]).toContain("50/100");
    expect(details["Yêu cầu"]).toBe("Đặt lịch tư vấn (chưa xác nhận lịch)");
    expect(details["Khung giờ mong muốn"]).toBe("Sáng thứ Ba (múi giờ Asia/Ho_Chi_Minh)");
    expect(details["Quy mô"]).toBe("11 đến 50 người");
    expect(details["Việc lặp lại 1"]).toContain("= 20 giờ/tháng, tự động 60%");
    expect(details["Thời gian mỗi tháng"]).toContain("tiết kiệm 10 giờ");
    expect(details[techCopy.vi.questions.q14.short]).toBe(techCopy.vi.questions.q14.options[1].label);
  });

  it("kiểm tra website: lọc mã phát hiện lạ, giới hạn điểm, ghi rõ nguồn số liệu", () => {
    const booking = normalizeBooking({
      tool: "seo",
      name: "Trần Bình",
      contact: "0901234567",
      timezone: "<script>",
      seo: { url: "https://example.test/", score: 250, coverage: 0.9, findings: ["title_missing", "khong_co", 5, "noindex_page"] },
    });
    expect(booking.timezone).toBe("");
    expect(booking.seo).toMatchObject({ score: null, coverage: 0.9, findings: ["title_missing", "noindex_page"] });
    const lead = toolToLead(booking, { id: "id-2", lang: "en", source });
    const details = Object.fromEntries(lead.details);
    expect(lead.topic).toBe("Kiểm tra website");
    expect(details["Phát hiện chính"]).toBe(`${seoCopy.vi.checks.title_missing.name} · ${seoCopy.vi.checks.noindex_page.name}`);
    expect(details["Nguồn số liệu"]).toContain("máy chủ không lưu");
  });

  it("tin gửi cho đội Aegis ghi loại “Công cụ miễn phí”", () => {
    const lead = toolToLead(normalizeBooking({ tool: "seo", name: "Trần Bình", contact: "binh@example.com", seo: { url: "https://example.test/" } }), { id: "id-3", lang: "vi", source });
    const slack = slackPayload(lead, { email: "sent", when: new Date("2026-12-12T03:00:00Z") });
    expect(slack.blocks[0]).toMatchObject({ text: { text: "Lead mới · Công cụ miễn phí · Kiểm tra website" } });
    const email = emailPayload(lead, { from: "a@example.com", to: "b@example.com", subjectTail: "Đặt lịch tư vấn" });
    expect(email.subject).toBe("[Website Aegis] Kiểm tra website – Trần Bình – Đặt lịch tư vấn");
    expect(email.text).toContain("Loại: Công cụ miễn phí");
  });
});

/* ------------------------------------------------------------------ Địa chỉ và chữ */
describe("công cụ miễn phí: địa chỉ và chữ", () => {
  it("mỗi công cụ có trang ở cả hai ngôn ngữ và chữ lối vào đủ", () => {
    for (const id of TOOL_IDS) {
      const route = SITE_ROUTES[TOOL_ROUTE[id]];
      expect(route.vi.startsWith("/cong-cu/")).toBe(true);
      expect(route.en?.startsWith("/free-tools/")).toBe(true);
      for (const lang of ["vi", "en"] as const) {
        const tool = hubCopy[lang].tools[id];
        expect(tool.name && tool.question && tool.lead && tool.cta && tool.limit, `${lang} ${id}`).toBeTruthy();
      }
    }
  });

  it("địa chỉ /free-tools của đề xuất chuyển về bản tiếng Việt", async () => {
    const rules = ((await nextConfig.redirects?.()) ?? []) as { source: string; destination: string }[];
    const to = (source: string) => rules.find((rule) => rule.source === source)?.destination;
    expect(to("/free-tools")).toBe("/cong-cu");
    expect(to("/free-tools/seo-audit")).toBe("/cong-cu/kiem-tra-website");
    expect(to("/free-tools/technology-check")).toBe("/cong-cu/kiem-tra-cong-nghe");
  });

  it("chữ công cụ không dùng dấu gạch dài và không ghi giá", () => {
    const text = JSON.stringify([hubCopy, seoCopy, techCopy]);
    expect(text).not.toContain("—");
    expect(text).not.toMatch(/[0-9][0-9.,]*\s*(triệu|VND|VNĐ|₫|đồng|USD)/i);
  });
});
