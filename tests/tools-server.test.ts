import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { MarketingPlan } from "@/lib/tools/marketing-plan";

/**
 * Hai cổng mới của công cụ miễn phí, gọi thẳng hàm xử lý: /api/tools/plan (AI soạn kế hoạch) và /api/tools/report (gửi báo cáo qua email).
 * Model AI, kho Upstash và Resend đều là bản giả trong bộ nhớ: không có yêu cầu mạng thật nào.
 */
const generateText = vi.fn();
vi.mock("ai", () => ({ generateText: (...args: unknown[]) => generateText(...args), jsonSchema: (schema: unknown) => schema, Output: { object: (options: unknown) => options } }));

const UPSTASH = "https://kho-thu.example.test";

/** Kho Upstash giả (lệnh đơn và /pipeline) + Resend giả */
function fakeServices({ counter = 1, resendOk = true, storeDown = false } = {}) {
  const store = new Map<string, string>();
  const calls: { url: string; body: unknown }[] = [];
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const body: unknown = init?.body ? JSON.parse(String(init.body)) : null;
    calls.push({ url, body });
    if (url.startsWith(UPSTASH)) {
      if (storeDown) return new Response("down", { status: 500 });
      expect((init?.headers as Record<string, string>).Authorization).toBe("Bearer khoa-kho-thu");
      if (url.endsWith("/pipeline")) return Response.json([{ result: counter }, { result: 1 }]);
      const [command, key, value] = body as string[];
      if (command === "SET") {
        store.set(key, value);
        return Response.json({ result: "OK" });
      }
      if (command === "GET") return Response.json({ result: store.get(key) ?? null });
      if (command === "DEL") {
        store.delete(key);
        return Response.json({ result: 1 });
      }
    }
    if (url === "https://api.resend.com/emails") return resendOk ? Response.json({ id: "thu-1" }) : new Response("no", { status: 500 });
    throw new Error(`yêu cầu mạng ngoài dự kiến: ${url}`);
  });
  vi.stubGlobal("fetch", fetchMock);
  return {
    store,
    calls,
    sets: () => calls.filter((call) => Array.isArray(call.body) && (call.body as string[])[0] === "SET"),
    mails: () => calls.filter((call) => call.url.includes("resend")),
  };
}

let ipSeq = 0;
function post(path: string, body: unknown, headers: Record<string, string> = {}) {
  ipSeq += 1;
  return new Request(`https://example.test${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: "https://example.test", host: "example.test", "x-forwarded-for": `10.0.${Math.floor(ipSeq / 250)}.${(ipSeq % 250) + 1}`, ...headers },
    body: JSON.stringify(body),
  });
}

const input = {
  stage: "channels",
  brand: "Lớp Học Mẫu",
  industry: "Trung tâm ngoại ngữ",
  market: "Đà Nẵng",
  audience: "Phụ huynh",
  product: "Khoá tiếng Anh thiếu nhi",
  goal: "Có thêm người đăng ký kiểm tra đầu vào",
  details: ["Trang mạng xã hội", "", ""],
  budget: "",
};
const plan = (capture = "Ghi tên và số điện thoại vào một bảng tính."): MarketingPlan => ({
  goal: "Có thêm người đăng ký kiểm tra đầu vào.",
  channel: { name: "Trang mạng xã hội", reason: "Doanh nghiệp đã có kênh này." },
  experiments: [1, 2, 3].map((n) => ({ title: `Thử nghiệm ${n}`, action: "Đăng bài.", measure: "Đếm tin nhắn." })),
  capture,
  weeks: [1, 2, 3, 4].map((n) => ({ focus: `Tuần ${n}`, tasks: [{ task: "Viết bài.", owner: "Người phụ trách nội dung", done: "Bài đã đăng." }] })),
  resources: ["Người viết nội dung"],
  assumptions: [],
});

beforeEach(() => {
  vi.resetModules();
  generateText.mockReset();
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://example.test");
  vi.stubEnv("UPSTASH_REDIS_REST_URL", UPSTASH);
  vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "khoa-kho-thu");
  vi.stubEnv("AI_GATEWAY_API_KEY", "khoa-ai-thu");
  vi.stubEnv("OPENAI_API_KEY", "");
  vi.stubEnv("RESEND_API_KEY", "khoa-thu");
  vi.stubEnv("CONTACT_FROM_EMAIL", "Aegis <bao-cao@example.test>");
  vi.stubEnv("PLAN_MODEL", "");
  vi.stubEnv("PLAN_DAILY_LIMIT", "");
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const planRoute = async () => (await import("@/app/api/tools/plan/route")).POST;
const reportRoute = async () => (await import("@/app/api/tools/report/route")).POST;
const planBody = (patch: Record<string, unknown> = {}) => ({ lang: "vi", input, website: "", elapsedMs: 20_000, ...patch });
const codeOf = async (response: Response) => ((await response.json()) as { code?: string }).code;

describe("cổng /api/tools/plan", () => {
  it("trả kế hoạch đã qua kiểm kèm chữ ký; chữ khách nhập chỉ nằm trong khối dữ liệu, không nằm trong lời dặn", async () => {
    fakeServices();
    generateText.mockResolvedValue({ output: plan() });
    const response = await (await planRoute())(post("/api/tools/plan", planBody()));
    const data = await response.json();
    expect(response.status).toBe(200);
    expect(data).toMatchObject({ ok: true, plan: plan(), input: { brand: "Lớp Học Mẫu", stage: "channels" } });
    expect(typeof data.sig).toBe("string");
    expect(response.headers.get("cache-control")).toBe("no-store");

    expect(generateText).toHaveBeenCalledTimes(1);
    const call = generateText.mock.calls[0][0] as { model: string; instructions: string; prompt: string };
    expect(call.model).toBe("anthropic/claude-sonnet-5.5");
    expect(call.instructions).not.toContain("Lớp Học Mẫu");
    expect(call.instructions).toContain("Vietnamese");
    expect(call.prompt).toContain("<business>");
    expect(call.prompt).toContain("Lớp Học Mẫu");
  });

  it("có OPENAI_API_KEY thì gọi thẳng OpenAI (model mặc định của OpenAI, không lưu bản trả lời), kể cả khi không có khoá AI Gateway", async () => {
    vi.stubEnv("AI_GATEWAY_API_KEY", "");
    vi.stubEnv("OPENAI_API_KEY", "khoa-openai-thu");
    fakeServices();
    generateText.mockResolvedValue({ output: plan() });
    const response = await (await planRoute())(post("/api/tools/plan", planBody()));
    expect((await response.json()).ok).toBe(true);
    const call = generateText.mock.calls[0][0] as { model: { provider: string; modelId: string }; providerOptions: { openai: { store: boolean } } };
    expect(call.model.provider).toMatch(/^openai/);
    expect(call.model.modelId).toBe("gpt-6.2-sol");
    expect(call.providerOptions.openai.store).toBe(false);

    vi.stubEnv("PLAN_MODEL", "gpt-6.1-terra");
    generateText.mockClear();
    await (await planRoute())(post("/api/tools/plan", planBody()));
    expect((generateText.mock.calls[0][0] as { model: { modelId: string } }).model.modelId).toBe("gpt-6.1-terra");
  });

  it("kế hoạch có số liệu bị loại: soạn lại một lần kèm lý do, vẫn trượt thì báo AI_REJECTED chứ không trả kế hoạch", async () => {
    fakeServices();
    generateText.mockResolvedValue({ output: plan("Tăng 20% lượt đăng ký.") });
    const response = await (await planRoute())(post("/api/tools/plan", planBody()));
    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ ok: false, code: "AI_REJECTED" });
    expect(generateText).toHaveBeenCalledTimes(2);
    expect((generateText.mock.calls[1][0] as { prompt: string }).prompt).toContain("percentages");
  });

  it("lượt đầu sai khuôn, lượt hai đạt thì trả kế hoạch của lượt hai", async () => {
    fakeServices();
    generateText.mockResolvedValueOnce({ output: { ...plan(), weeks: [] } }).mockResolvedValueOnce({ output: plan() });
    const response = await (await planRoute())(post("/api/tools/plan", planBody({ lang: "en" })));
    expect((await response.json()).ok).toBe(true);
    expect((generateText.mock.calls[0][0] as { instructions: string }).instructions).toContain("English");
  });

  it("model lỗi thì báo AI_FAILED, không dựng kế hoạch thay", async () => {
    fakeServices();
    generateText.mockRejectedValue(new Error("hết giờ"));
    const response = await (await planRoute())(post("/api/tools/plan", planBody()));
    expect(await response.json()).toEqual({ ok: false, code: "AI_FAILED" });
  });

  it("thiếu mục bắt buộc, ô bẫy có chữ, gửi quá nhanh hoặc khác nguồn: từ chối trước khi gọi AI", async () => {
    fakeServices();
    const route = await planRoute();
    expect(await codeOf(await route(post("/api/tools/plan", planBody({ input: { ...input, goal: " " } }))))).toBe("VALIDATION");
    expect(await codeOf(await route(post("/api/tools/plan", planBody({ website: "http://spam.test" }))))).toBe("BAD_REQUEST");
    expect(await codeOf(await route(post("/api/tools/plan", planBody({ elapsedMs: 200 }))))).toBe("BAD_REQUEST");
    expect((await route(post("/api/tools/plan", planBody(), { origin: "https://khac.test" }))).status).toBe(403);
    expect(generateText).not.toHaveBeenCalled();
  });

  it("vượt giới hạn trên kho đếm chung thì từ chối và không gọi AI", async () => {
    // Kho giả trả cùng một số đếm (61) cho mọi khoá, nên giới hạn theo IP chặn trước trần của cả website
    fakeServices({ counter: 61 });
    const response = await (await planRoute())(post("/api/tools/plan", planBody()));
    expect(response.status).toBe(429);
    expect(["DAILY_LIMIT", "RATE_LIMITED"]).toContain(await codeOf(response));
    expect(generateText).not.toHaveBeenCalled();
  });

  it("hết trần số lượt trong ngày của cả website thì báo DAILY_LIMIT", async () => {
    // Số đếm 3: còn trong giới hạn theo IP (3 lượt mỗi 10 phút, 8 lượt mỗi ngày) nhưng vượt trần 2 lượt của cả website
    vi.stubEnv("PLAN_DAILY_LIMIT", "2");
    fakeServices({ counter: 3 });
    const response = await (await planRoute())(post("/api/tools/plan", planBody()));
    expect(await response.json()).toEqual({ ok: false, code: "DAILY_LIMIT" });
    expect(generateText).not.toHaveBeenCalled();
  });

  it("trần số lượt đọc từ PLAN_DAILY_LIMIT; giá trị sai thì dùng mức mặc định", async () => {
    const { planDailyLimit, PLAN_DEFAULT_DAILY_LIMIT } = await import("@/lib/tools/plan-ai");
    vi.stubEnv("PLAN_DAILY_LIMIT", "2");
    expect(planDailyLimit()).toBe(2);
    vi.stubEnv("PLAN_DAILY_LIMIT", "abc");
    expect(planDailyLimit()).toBe(PLAN_DEFAULT_DAILY_LIMIT);
  });

  it("kho đếm chung lỗi thì từ chối (không chạy tạm bằng bộ đếm trong bộ nhớ)", async () => {
    fakeServices({ storeDown: true });
    const response = await (await planRoute())(post("/api/tools/plan", planBody()));
    expect(await response.json()).toEqual({ ok: false, code: "NOT_CONFIGURED" });
    expect(generateText).not.toHaveBeenCalled();
  });

  it("thiếu khoá AI thì báo NOT_CONFIGURED", async () => {
    fakeServices();
    vi.stubEnv("AI_GATEWAY_API_KEY", "");
    const response = await (await planRoute())(post("/api/tools/plan", planBody()));
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ ok: false, code: "NOT_CONFIGURED" });
  });
});

const cost = {
  scope: { articles: { qty: 8, inhouse: true, outsource: true } },
  inhouse: { roles: [{ name: "Nội dung", monthly: 100, share: 50 }], tools: null, management: null, hiring: null },
  outsource: { fee: 80, internal: null, extra: null, tools: null },
};
const reportBody = (patch: Record<string, unknown> = {}) => ({ tool: "cost", lang: "vi", email: " khach@example.com ", cost, website: "", elapsedMs: 5_000, ...patch });

describe("cổng /api/tools/report", () => {
  it("lưu bản báo cáo 30 ngày, gửi liên kết riêng qua email, không lưu địa chỉ email và không tạo lead", async () => {
    const services = fakeServices();
    const response = await (await reportRoute())(post("/api/tools/report", reportBody()));
    expect(await response.json()).toEqual({ ok: true });

    const [set] = services.sets();
    const [, key, value, ex, ttl] = set.body as [string, string, string, string, number];
    expect(key).toMatch(/^report:[A-Za-z0-9_-]{24}$/);
    expect([ex, ttl]).toEqual(["EX", 30 * 24 * 60 * 60]);
    expect(JSON.parse(value)).toMatchObject({ v: 1, lang: "vi", data: { tool: "cost", cost: { outsource: { fee: 80 } } } });
    expect(value).not.toContain("khach@example.com");

    const [mail] = services.mails();
    const sent = mail.body as { from: string; to: string[]; subject: string; text: string; html: string };
    expect(sent.to).toEqual(["khach@example.com"]);
    expect(sent.from).toBe("Aegis <bao-cao@example.test>");
    expect(sent.subject).toBe("Báo cáo Chi phí đội Marketing của bạn | Aegis");
    const id = key.slice("report:".length);
    expect(sent.text).toContain(`https://example.test/bao-cao/${id}`);
    expect(sent.html).toContain(`https://example.test/bao-cao/${id}`);
    expect(sent.text + sent.html).not.toContain("—");
    // Chỉ có kho lưu và Resend được gọi: không có Slack, không có cổng lead
    expect(services.calls.every((call) => call.url.startsWith(UPSTASH) || call.url.includes("resend"))).toBe(true);

    const { loadReport } = await import("@/lib/tools/report-store");
    expect((await loadReport(id))?.data).toMatchObject({ tool: "cost" });
    expect(await loadReport("A".repeat(24))).toBeNull();
    const before = services.calls.length;
    expect(await loadReport("../etc")).toBeNull();
    expect(services.calls.length).toBe(before);
  });

  it("bản tiếng Anh gửi liên kết /en/report", async () => {
    const services = fakeServices();
    await (await reportRoute())(post("/api/tools/report", reportBody({ lang: "en" })));
    const sent = services.mails()[0].body as { subject: string; text: string };
    expect(sent.subject).toBe("Your Marketing team cost report | Aegis");
    expect(sent.text).toMatch(/https:\/\/example\.test\/en\/report\/[A-Za-z0-9_-]{24}/);
  });

  it("gửi email lỗi thì xoá bản vừa lưu và báo DELIVERY_FAILED (không báo thành công giả)", async () => {
    const services = fakeServices({ resendOk: false });
    const response = await (await reportRoute())(post("/api/tools/report", reportBody()));
    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ ok: false, code: "DELIVERY_FAILED" });
    expect(services.store.size).toBe(0);
  });

  it("email sai dạng, công cụ lạ, ô bẫy, bảng tính rỗng: từ chối và không lưu gì", async () => {
    const services = fakeServices();
    const route = await reportRoute();
    expect(await codeOf(await route(post("/api/tools/report", reportBody({ email: "khach@" }))))).toBe("INVALID_EMAIL");
    expect(await codeOf(await route(post("/api/tools/report", reportBody({ tool: "khac" }))))).toBe("BAD_REQUEST");
    expect(await codeOf(await route(post("/api/tools/report", reportBody({ website: "x" }))))).toBe("BAD_REQUEST");
    expect(await codeOf(await route(post("/api/tools/report", reportBody({ cost: {} }))))).toBe("BAD_REPORT");
    expect(await codeOf(await route(post("/api/tools/report", reportBody({ tool: "tech", tech: { answers: {} } }))))).toBe("BAD_REPORT");
    expect(services.sets()).toHaveLength(0);
    expect(services.mails()).toHaveLength(0);
  });

  it("kết quả do máy chủ làm ra (kế hoạch, kiểm tra website) chỉ được lưu khi kèm đúng chữ ký máy chủ đã cấp", async () => {
    const services = fakeServices();
    generateText.mockResolvedValue({ output: plan() });
    const made = await (await (await planRoute())(post("/api/tools/plan", planBody()))).json();
    const route = await reportRoute();

    const forged = { input: made.input, plan: { ...made.plan, capture: "Nội dung tự chế dưới tên của website." }, sig: made.sig };
    expect(await codeOf(await route(post("/api/tools/report", reportBody({ tool: "plan", plan: forged }))))).toBe("BAD_REPORT");
    expect(await codeOf(await route(post("/api/tools/report", reportBody({ tool: "plan", plan: { input: made.input, plan: made.plan } }))))).toBe("BAD_REPORT");
    expect(await codeOf(await route(post("/api/tools/report", reportBody({ tool: "seo", seo: { summary: { status: "ok" }, sig: made.sig } }))))).toBe("BAD_REPORT");
    expect(services.sets()).toHaveLength(0);

    const ok = await route(post("/api/tools/report", reportBody({ tool: "plan", plan: { input: made.input, plan: made.plan, sig: made.sig } })));
    expect(await ok.json()).toEqual({ ok: true });
    expect(JSON.parse((services.sets()[0].body as string[])[2]).data).toMatchObject({ tool: "plan", plan: { capture: plan().capture } });

    const { signResult } = await import("@/lib/tools/report-store");
    const summary = { status: "ok", findings: [] };
    const seo = await route(post("/api/tools/report", reportBody({ tool: "seo", seo: { summary, sig: signResult("seo", summary) } })));
    expect(await seo.json()).toEqual({ ok: true });
  });

  it("chưa đủ cấu hình (thiếu địa chỉ gửi email) thì báo NOT_CONFIGURED và không ký kết quả", async () => {
    fakeServices();
    vi.stubEnv("CONTACT_FROM_EMAIL", "");
    const response = await (await reportRoute())(post("/api/tools/report", reportBody()));
    expect(response.status).toBe(503);
    const { signResult, isReportConfigured } = await import("@/lib/tools/report-store");
    expect(isReportConfigured()).toBe(false);
    expect(signResult("seo", { a: 1 })).toBeUndefined();
  });
});

describe("báo cáo: mã và email", () => {
  it("mã báo cáo đúng 24 ký tự base64url; email phải có tên miền", async () => {
    const { isReportId, readEmail } = await import("@/lib/tools/report");
    expect(isReportId("abcDEF123_-abcDEF123_-ab")).toBe(true);
    expect(isReportId("abc")).toBe(false);
    expect(isReportId("abcDEF123_-abcDEF123_-a/")).toBe(false);
    expect(readEmail(" a.b@example.com ")).toBe("a.b@example.com");
    for (const bad of ["a@b", "a b@example.com", "a@example.com, c@example.com", "<a@example.com>", 5, null]) expect(readEmail(bad), String(bad)).toBeNull();
  });
});
