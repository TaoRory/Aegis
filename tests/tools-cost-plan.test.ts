import { describe, expect, it } from "vitest";

import nextConfig from "../next.config";
import { hubCopy, HOME_ENTRIES, TOOL_IDS } from "@/content/main/tools/hub";
import { planCopy } from "@/content/main/tools/marketing";
import { reportCopy } from "@/content/main/tools/report";
import { costCopy } from "@/content/main/tools/team-cost";
import { bookingAsk, normalizeBooking, toolToLead, validateBooking } from "@/lib/tools/booking";
import { missingPlanFields, normalizePlanInput, PLAN_JSON_SCHEMA, PLAN_STAGES, planLimits, planViolations, readPlan, type MarketingPlan, type PlanInput } from "@/lib/tools/marketing-plan";
import { parseAmount, parseOptional } from "@/lib/tools/number";
import { compareTeamCost, COST_SCOPE_IDS, normalizeCostInput, type CostInput } from "@/lib/tools/team-cost";

const source = { path: "/cong-cu", referrer: "", utm: {} } as never;

/* ------------------------------------------------------------------ Đọc số khách gõ */
describe("đọc số khách gõ vào ô nhập", () => {
  it("nhận dấu ngăn nghìn kiểu Việt Nam lẫn quốc tế", () => {
    expect(parseAmount("75.000")).toBe(75_000);
    expect(parseAmount("75,000")).toBe(75_000);
    expect(parseAmount("1.250.000")).toBe(1_250_000);
    expect(parseAmount("1.234,5")).toBe(1234.5);
    expect(parseAmount("1,234.5")).toBe(1234.5);
    expect(parseAmount(" 12 000 ")).toBe(12_000);
  });

  it("một dấu không theo sau đúng ba chữ số là dấu thập phân", () => {
    expect(parseAmount("2,5")).toBe(2.5);
    expect(parseAmount("2.5")).toBe(2.5);
    expect(parseAmount("0,25")).toBe(0.25);
  });

  it("không đọc được hoặc không dương thì là 0; ô tuỳ chọn để trống là null", () => {
    for (const raw of ["", "abc", "-5", "1e9", "12 triệu", "."]) expect(parseAmount(raw), raw).toBe(0);
    expect(parseOptional("  ")).toBeNull();
    expect(parseOptional("0")).toBe(0);
    expect(parseOptional("40")).toBe(40);
  });
});

/* ------------------------------------------------------------------ Chi phí đội Marketing */
// Số trong bài là đơn vị trừu tượng để kiểm phép tính, không phải mức lương hay mức phí nào.
const both = { inhouse: true, outsource: true };
const baseCost = (): CostInput => ({
  scope: { articles: { qty: 8, ...both }, videos: { qty: 4, ...both } },
  inhouse: {
    roles: [
      { name: "Nội dung", monthly: 100, share: 50 },
      { name: "Thiết kế", monthly: 200, share: 100 },
    ],
    tools: 10,
    management: 0,
    hiring: 0,
  },
  outsource: { fee: 300, internal: 20, extra: 0, tools: 0 },
});

describe("chi phí đội Marketing: so sánh trên cùng khối lượng", () => {
  it("tính tay: nội bộ 100×50% + 200×100% + 10 = 260; thuê ngoài 300 + 20 = 320; nội bộ thấp hơn 60", () => {
    const result = compareTeamCost(baseCost());
    expect(result.inhouse).toMatchObject({ staff: 250, tools: 10, total: 260 });
    expect(result.outsource).toMatchObject({ fee: 300, internal: 20, total: 320 });
    expect(result).toMatchObject({ comparable: true, difference: 60, lower: "inhouse", blockers: [], gaps: [] });
  });

  it("công cụ nêu đúng cả khi thuê ngoài thấp hơn hoặc hai bên bằng nhau", () => {
    const cheaper = baseCost();
    cheaper.outsource.fee = 150;
    expect(compareTeamCost(cheaper)).toMatchObject({ lower: "outsource", difference: 90 });
    const equal = baseCost();
    equal.outsource.fee = 240;
    expect(compareTeamCost(equal)).toMatchObject({ lower: "equal", difference: 0 });
  });

  it("khối lượng hai bên chưa bằng nhau thì ẩn con số chênh lệch nhưng vẫn có tổng từng bên", () => {
    const input = baseCost();
    input.scope.videos = { qty: 4, inhouse: true, outsource: false };
    input.scope.landing = { qty: 1, inhouse: false, outsource: true };
    const result = compareTeamCost(input);
    expect(result).toMatchObject({ comparable: false, difference: null, lower: null, onlyInhouse: ["videos"], onlyOutsource: ["landing"] });
    expect(result.blockers).toEqual(["scope_mismatch"]);
    expect(result.inhouse.total).toBe(260);
    expect(result.outsource.total).toBe(320);
  });

  it("thiếu khối lượng, thiếu vai trò, vai trò thiếu tỷ lệ thời gian hoặc thiếu phí gói thì chưa so sánh", () => {
    const empty: CostInput = { scope: {}, inhouse: { roles: [], tools: null, management: null, hiring: null }, outsource: { fee: null, internal: null, extra: null, tools: null } };
    expect(compareTeamCost(empty).blockers).toEqual(["no_scope", "no_roles", "no_fee"]);
    const noShare = baseCost();
    noShare.inhouse.roles[1].share = null;
    const result = compareTeamCost(noShare);
    expect(result.blockers).toEqual(["role_share"]);
    expect(result.rolesMissingShare).toEqual([1]);
    // Vai trò chưa có tỷ lệ thời gian không được tính trọn vào chi phí: không có tỷ lệ mặc định
    expect(result.inhouse.staff).toBe(50);
  });

  it("khoản tuỳ chọn để trống tính là 0 và được nêu là giả định còn thiếu", () => {
    const input = baseCost();
    input.inhouse.management = null;
    input.inhouse.hiring = null;
    input.outsource.extra = null;
    const result = compareTeamCost(input);
    expect(result.gaps).toEqual(["inhouse_management", "inhouse_hiring", "outsource_extra"]);
    expect(result.comparable).toBe(true);
    for (const lang of ["vi", "en"] as const) for (const gap of result.gaps) expect(costCopy[lang].result.gaps[gap], `${lang} ${gap}`).toBeTruthy();
  });

  it("dòng khối lượng không có số lượng bị bỏ qua; đầu việc chưa bên nào nhận được nêu riêng", () => {
    const input = baseCost();
    input.scope.meetings = { qty: 0, inhouse: true, outsource: false };
    input.scope.onsite = { qty: 2, inhouse: false, outsource: false };
    const result = compareTeamCost(input);
    expect(result.scope.map((row) => row.id)).toEqual(["articles", "videos", "onsite"]);
    expect(result.neither).toEqual(["onsite"]);
    expect(result.comparable).toBe(true);
  });

  it("dữ liệu lạ từ trình duyệt được lọc: sai kiểu coi như để trống, tối đa năm vai trò", () => {
    const junk = normalizeCostInput({
      scope: { articles: { qty: "8", inhouse: 1 }, khac: { qty: 3 }, videos: { qty: 2, inhouse: true, outsource: "yes" } },
      inhouse: { roles: Array.from({ length: 9 }, () => ({ name: "  A   B ", monthly: 10, share: 250 })), tools: -4 },
      outsource: "x",
    });
    expect(Object.keys(junk.scope)).toEqual(["videos"]);
    expect(junk.scope.videos).toEqual({ qty: 2, inhouse: true, outsource: false });
    expect(junk.inhouse.roles).toHaveLength(5);
    expect(junk.inhouse.roles[0]).toEqual({ name: "A B", monthly: 10, share: null });
    expect(junk.inhouse.tools).toBeNull();
    expect(junk.outsource.fee).toBeNull();
    expect(normalizeCostInput(baseCost())).toEqual(baseCost());
  });

  it("mỗi dòng khối lượng và mỗi lý do chưa so sánh có chữ ở cả hai ngôn ngữ", () => {
    for (const lang of ["vi", "en"] as const) {
      for (const id of COST_SCOPE_IDS) expect(costCopy[lang].scope.items[id], `${lang} ${id}`).toBeTruthy();
      for (const blocker of ["no_scope", "scope_mismatch", "no_roles", "role_share", "no_fee"] as const) expect(costCopy[lang].result.blockers[blocker], `${lang} ${blocker}`).toBeTruthy();
    }
  });
});

/* ------------------------------------------------------------------ Kế hoạch Marketing */
const planInput = (patch: Partial<PlanInput> = {}): PlanInput => ({
  stage: "starting",
  brand: "Lớp Học Mẫu",
  industry: "Trung tâm ngoại ngữ",
  market: "Đà Nẵng",
  audience: "Phụ huynh có con học tiểu học",
  product: "Khoá tiếng Anh thiếu nhi",
  goal: "Có thêm người đăng ký kiểm tra đầu vào",
  details: ["Một giáo viên viết bài", "", "Mạng xã hội"],
  budget: "",
  ...patch,
});

const plan = (patch: Partial<MarketingPlan> = {}): MarketingPlan => ({
  goal: "Có thêm phụ huynh đăng ký kiểm tra đầu vào.",
  channel: { name: "Trang mạng xã hội của trung tâm", reason: "Phụ huynh đang dùng mạng xã hội và trung tâm đã có người viết bài." },
  experiments: [1, 2, 3].map((n) => ({ title: `Thử nghiệm ${n}`, action: "Đăng hai bài kể một buổi học.", measure: "Đếm số tin nhắn hỏi về lớp trong tuần." })),
  capture: "Ghi tên và số điện thoại vào một bảng tính dùng chung.",
  weeks: [1, 2, 3, 4].map((n) => ({ focus: `Trọng tâm tuần ${n}`, tasks: [{ task: "Viết ba bài đăng.", owner: "Giáo viên phụ trách nội dung", done: "Ba bài đã đăng." }] })),
  resources: ["Một người viết nội dung", "Một người trả lời tin nhắn"],
  assumptions: ["Trung tâm dành được vài giờ mỗi tuần."],
  ...patch,
});

describe("kế hoạch Marketing: dữ liệu vào", () => {
  it("cắt khoảng trắng, giới hạn độ dài, bỏ giai đoạn lạ", () => {
    const input = normalizePlanInput({ stage: "khac", brand: "  A   B ", goal: "x".repeat(900), details: ["  một ", 5], budget: 12 });
    expect(input).toMatchObject({ stage: "", brand: "A B", details: ["một", "", ""], budget: "" });
    expect(input.goal).toHaveLength(planLimits.goal);
    expect(normalizePlanInput(null).brand).toBe("");
  });

  it("bảy mục bắt buộc; ba câu theo nhánh và ngân sách không bắt buộc", () => {
    expect(missingPlanFields(normalizePlanInput({}))).toEqual(["stage", "brand", "industry", "market", "audience", "product", "goal"]);
    expect(missingPlanFields(planInput({ details: ["", "", ""] }))).toEqual([]);
  });

  it("mỗi nhánh có đủ ba câu hỏi ở cả hai ngôn ngữ", () => {
    for (const lang of ["vi", "en"] as const) {
      for (const stage of PLAN_STAGES) {
        expect(planCopy[lang].details[stage]).toHaveLength(3);
        expect(planCopy[lang].stage.options[stage].label).toBeTruthy();
      }
    }
  });
});

describe("kế hoạch Marketing: kiểm đầu ra của AI", () => {
  it("nhận kế hoạch đúng khuôn", () => {
    expect(readPlan(plan())).toEqual(plan());
    expect(readPlan(JSON.parse(JSON.stringify(plan({ assumptions: [] }))))?.assumptions).toEqual([]);
  });

  it("từ chối kế hoạch sai khuôn: không đủ ba thử nghiệm, không đủ bốn tuần, việc thiếu người phụ trách, chữ quá dài", () => {
    expect(readPlan(null)).toBeNull();
    expect(readPlan("kế hoạch")).toBeNull();
    expect(readPlan(plan({ experiments: plan().experiments.slice(0, 2) }))).toBeNull();
    expect(readPlan(plan({ weeks: [...plan().weeks, plan().weeks[0]] }))).toBeNull();
    expect(readPlan(plan({ weeks: plan().weeks.map((week) => ({ ...week, tasks: [] })) }))).toBeNull();
    expect(readPlan(plan({ weeks: plan().weeks.map((week) => ({ ...week, tasks: [{ task: "Viết bài", owner: "", done: "Xong" }] })) }))).toBeNull();
    expect(readPlan(plan({ channel: { name: "x".repeat(200), reason: "y" } }))).toBeNull();
    expect(readPlan(plan({ resources: [] }))).toBeNull();
    expect(readPlan({ ...plan(), goal: 5 })).toBeNull();
  });

  it("khuôn JSON giao cho AI có đúng các mục mà bộ đọc yêu cầu", () => {
    expect([...PLAN_JSON_SCHEMA.required].sort()).toEqual(Object.keys(plan()).sort());
    expect(PLAN_JSON_SCHEMA.additionalProperties).toBe(false);
  });

  it("kế hoạch sạch thì không vi phạm; số nhỏ (số bài trong tuần) được phép", () => {
    expect(planViolations(plan({ capture: "Mỗi tuần đăng 3 bài và ghi lại 10 người hỏi đầu tiên." }), planInput())).toEqual([]);
  });

  it("loại kế hoạch có tỷ lệ phần trăm, số tiền, số lớn, đường dẫn hoặc tên Aegis", () => {
    const hit = (text: string) => planViolations(plan({ capture: text }), planInput());
    expect(hit("Tăng 20% lượt đăng ký.")).toEqual(["percent"]);
    expect(hit("Tăng hai mươi phần trăm.")).toEqual(["percent"]);
    expect(hit("Chi 5 triệu cho quảng cáo.")).toEqual(["money"]);
    expect(hit("Budget of $200 a week.")).toContain("money");
    expect(hit("Tiếp cận 15000 phụ huynh.")).toEqual(["big_number"]);
    expect(hit("Tiếp cận 15.000 phụ huynh.")).toEqual(["big_number"]);
    expect(hit("Xem mẫu tại https://example.test/mau")).toEqual(["link"]);
    expect(hit("Liên hệ Aegis để được hỗ trợ.")).toEqual(["aegis"]);
    const lastWeek = plan().weeks.map((week, i) => (i === 3 ? { ...week, tasks: [{ task: "Tổng kết", owner: "Chủ trung tâm", done: "Đạt 30% mục tiêu" }] } : week));
    expect(planViolations(plan({ weeks: lastWeek }), planInput())).toEqual(["percent"]);
  });

  it("cụm khách đã tự nhập thì được nhắc lại (ngân sách, năm trong tên thương hiệu)", () => {
    const input = planInput({ budget: "5 triệu mỗi tháng", brand: "Lớp 2026" });
    expect(planViolations(plan({ capture: "Dùng ngân sách 5 triệu cho bài đăng của Lớp 2026." }), input)).toEqual([]);
    expect(planViolations(plan({ capture: "Dùng ngân sách 8 triệu." }), input)).toEqual(["money"]);
  });
});

/* ------------------------------------------------------------------ Yêu cầu gửi cho Aegis */
describe("yêu cầu từ bảng tính chi phí và kế hoạch Marketing", () => {
  it("báo giá theo khối lượng: chỉ khối lượng được gửi, không có con số chi phí nào", () => {
    const booking = normalizeBooking({
      tool: "cost",
      name: "Lê Chi",
      contact: "chi@example.com",
      cost: {
        scope: { articles: { qty: 8, inhouse: true, outsource: true }, videos: { qty: 2.5, inhouse: true, outsource: false }, khac: { qty: 1 } },
        inhouse: { roles: [{ monthly: 987654 }] },
        outsource: { fee: 123456 },
      },
    });
    expect(validateBooking(booking)).toEqual({});
    const lead = toolToLead(booking, { id: "id-4", lang: "vi", source });
    const details = Object.fromEntries(lead.details);
    expect(lead.topic).toBe("Chi phí đội Marketing");
    expect(details["Yêu cầu"]).toBe("Báo giá theo khối lượng (chưa báo giá)");
    expect(details[costCopy.vi.scope.items.articles]).toContain("8 mỗi tháng");
    expect(details[costCopy.vi.scope.items.videos]).toContain("2,5 mỗi tháng");
    expect(JSON.stringify(lead)).not.toMatch(/987654|123456/);
    expect(bookingAsk("cost")).toBe("Báo giá theo khối lượng");
    expect(bookingAsk("plan")).toBe("Đặt lịch tư vấn");
  });

  it("kế hoạch Marketing: gửi thông tin khách khai, không gửi bản kế hoạch do AI soạn", () => {
    const booking = normalizeBooking({ tool: "plan", name: "Lê Chi", contact: "0901234567", need: "Phần nội dung", plan: { ...planInput(), plan: plan(), experiments: plan().experiments } });
    expect(validateBooking(booking)).toEqual({});
    const lead = toolToLead(booking, { id: "id-5", lang: "en", source });
    const details = Object.fromEntries(lead.details);
    expect(lead.topic).toBe("Kế hoạch Marketing 30 ngày");
    expect(details["Giai đoạn"]).toBe(planCopy.vi.stage.options.starting.label);
    expect(details[planCopy.vi.fields.brand.label]).toBe("Lớp Học Mẫu");
    expect(details["Nguồn số liệu"]).toContain("không gửi kèm");
    expect(JSON.stringify(lead)).not.toContain("Thử nghiệm 1");
  });
});

/* ------------------------------------------------------------------ Địa chỉ và chữ */
describe("công cụ Marketing: địa chỉ và chữ", () => {
  it("địa chỉ của đề xuất chuyển về bản tiếng Việt", async () => {
    const rules = ((await nextConfig.redirects?.()) ?? []) as { source: string; destination: string }[];
    const to = (from: string) => rules.find((rule) => rule.source === from)?.destination;
    expect(to("/free-tools/team-cost")).toBe("/cong-cu/chi-phi-doi-marketing");
    expect(to("/free-tools/marketing-growth")).toBe("/cong-cu/ke-hoach-marketing");
  });

  it("ba lối vào trên trang chủ theo thứ tự Website, Marketing, Công nghệ và chỉ dùng công cụ có thật", () => {
    expect(HOME_ENTRIES.map((ids) => ids[0])).toEqual(["seo", "plan", "tech"]);
    expect(HOME_ENTRIES.flat().every((id) => TOOL_IDS.includes(id))).toBe(true);
  });

  it("lối vào kế hoạch Marketing tiếng Anh giữ nguyên chữ của đề xuất", () => {
    expect(hubCopy.en.tools.plan).toMatchObject({ question: "Where could your next customers come from?", lead: "Get three growth ideas and a 30-day plan for your business.", cta: "Build my plan" });
  });

  it("chữ không dùng dấu gạch dài và không ghi giá", () => {
    const text = JSON.stringify([costCopy, planCopy, reportCopy, hubCopy]);
    expect(text).not.toContain("—");
    expect(text).not.toMatch(/[0-9][0-9.,]*\s*(triệu|VND|VNĐ|₫|đồng|USD)/i);
  });
});

/* ------------------------------------------------------------------ Chính sách bảo mật */
describe("chính sách bảo mật: nói đúng cách công cụ xử lý dữ liệu", async () => {
  const { privacyCopy } = await import("@/content/main/tools/privacy");
  const { REPORT_TTL_DAYS } = await import("@/lib/tools/report");

  it("có mục cho từng công cụ mới và cho báo cáo gửi qua email, ở cả hai ngôn ngữ", () => {
    for (const lang of ["vi", "en"] as const) {
      const whens = privacyCopy[lang].sections.flatMap((section) => section.items ?? []).map((item) => item.when);
      for (const when of ["toolCost", "toolPlanOpenai", "toolPlanGateway", "report"] as const) expect(whens, `${lang} ${when}`).toContain(when);
    }
  });

  it("thời hạn lưu báo cáo ghi trong chính sách khớp với thời hạn thật trong mã", () => {
    const item = (lang: "vi" | "en") => privacyCopy[lang].sections.flatMap((section) => section.items ?? []).find((entry) => entry.when === "report")?.text ?? "";
    expect(item("vi")).toContain(`${REPORT_TTL_DAYS} ngày`);
    expect(item("en")).toContain(`${REPORT_TTL_DAYS} days`);
    expect(JSON.stringify(privacyCopy)).not.toContain("—");
  });
});
