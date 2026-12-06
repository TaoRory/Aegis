import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { deliverLead, isLeadDeliveryConfigured } from "@/lib/leads/deliver";
import { emailPayload, escapeSlack, SLACK_MESSAGE_MAX, slackPayload, vnTime } from "@/lib/leads/format";
import { leadId, leadSource, type Lead } from "@/lib/leads/schema";
import { rateLimit } from "@/lib/rate-limit";

const lead: Lead = {
  id: "0b0e7f3c-1a2b-4c3d-8e4f-5a6b7c8d9e0f",
  kind: "consultation",
  lang: "vi",
  topic: "Marketing",
  details: [
    ["Hạng mục", "Marketing"],
    ["Mốc thời gian", "Trong 1 tháng"],
  ],
  message: "Cần tư vấn <b>gấp</b> & chi tiết",
  name: "Nguyễn Văn A",
  contact: "a@example.com",
  company: "Công ty A",
  source: { path: "/marketing-thue-ngoai", utm: { utm_source: "google" } },
};

const SLACK_URL = "https://hooks.slack.com/services/T000/B000/XXXX";

/** Dựng fetch giả: trả về mã trạng thái theo từng nơi nhận, ghi lại các lần gọi */
function fakeFetch(status: { email: number; slack: number }) {
  const calls: { sink: "email" | "slack"; body: Record<string, unknown> }[] = [];
  const fn = vi.fn(async (url: string, init: { body: string }) => {
    const sink = url.includes("resend.com") ? "email" : "slack";
    calls.push({ sink, body: JSON.parse(init.body) });
    return new Response(null, { status: status[sink] });
  });
  vi.stubGlobal("fetch", fn);
  return calls;
}

/** `defer` giả: gom việc hẹn lại để kiểm thử tự chạy (giống after() chạy sau khi đã trả lời) */
function deferred() {
  const tasks: (() => Promise<void>)[] = [];
  return { defer: (task: () => Promise<void>) => void tasks.push(task), run: () => Promise.all(tasks.map((task) => task())), tasks };
}

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubEnv("RESEND_API_KEY", "re_test");
  vi.stubEnv("CONTACT_TO_EMAIL", "team@example.com");
  vi.stubEnv("SLACK_LEADS_WEBHOOK_URL", SLACK_URL);
  vi.stubEnv("LEAD_PRIMARY_SINK", "");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("định dạng tin", () => {
  it("Slack: thoát & < > để khách không chèn được lệnh réo kênh", () => {
    expect(escapeSlack("<!channel> a & b")).toBe("&lt;!channel&gt; a &amp; b");
    const payload = JSON.stringify(slackPayload({ ...lead, name: "<!here>" }, { email: "sent", when: new Date(0) }));
    expect(payload).not.toContain("<!here>");
    expect(payload).toContain("&lt;b&gt;gấp&lt;/b&gt; &amp; chi tiết");
  });

  it("Slack: lời nhắn dài bị cắt ở giới hạn", () => {
    const payload = slackPayload({ ...lead, message: "x".repeat(SLACK_MESSAGE_MAX + 500) }, { email: "sent", when: new Date(0) });
    const block = payload.blocks.find((b) => "text" in b && typeof b.text === "object" && b.text.text.startsWith("*Lời nhắn*"));
    const text = (block as { text: { text: string } }).text.text;
    expect(text.length).toBeLessThanOrEqual(SLACK_MESSAGE_MAX + "*Lời nhắn*\n".length);
    expect(text.endsWith("…")).toBe(true);
  });

  it("Slack: dòng cuối có mã lead, giờ Việt Nam, nguồn và trạng thái email", () => {
    const when = new Date("2026-12-05T07:03:00Z");
    const payload = JSON.stringify(slackPayload(lead, { email: "sent", when }));
    expect(payload).toContain(lead.id);
    expect(payload).toContain(vnTime(when));
    expect(vnTime(when)).toContain("14:03");
    expect(payload).toContain("/marketing-thue-ngoai");
    expect(payload).toContain("utm_source=google");
    expect(payload).toContain("Email: đã gửi");
  });

  it("Slack: email lỗi thì có cảnh báo bản duy nhất", () => {
    expect(JSON.stringify(slackPayload(lead, { email: "failed", when: new Date(0) }))).toContain("bản duy nhất");
    expect(JSON.stringify(slackPayload(lead, { email: "sent", when: new Date(0) }))).not.toContain("bản duy nhất");
  });

  it("Email: thoát HTML, đặt reply_to khi liên hệ là email, không đặt khi là số điện thoại", () => {
    const mail = emailPayload(lead, { from: "Aegis <a@b.c>", to: "team@example.com", subjectTail: "Trong 1 tháng" });
    expect(mail.html).toContain("&lt;b&gt;gấp&lt;/b&gt; &amp; chi tiết");
    expect(mail.html).not.toContain("<b>gấp</b>");
    expect(mail.reply_to).toBe("a@example.com");
    expect(mail.subject).toBe("[Website Aegis] Marketing – Nguyễn Văn A – Trong 1 tháng");
    expect(emailPayload({ ...lead, contact: "0912345678" }, { from: "x", to: "y" })).not.toHaveProperty("reply_to");
  });
});

describe("nguồn và mã lead", () => {
  it("chỉ nhận Referer cùng tên miền, lấy đường dẫn và utm", () => {
    expect(leadSource("https://aegisgrp.co/lien-he?utm_source=fb&x=1", "aegisgrp.co")).toEqual({ path: "/lien-he", utm: { utm_source: "fb" } });
    expect(leadSource("https://evil.example/lien-he", "aegisgrp.co")).toEqual({ path: "", utm: {} });
    expect(leadSource("không phải url", "aegisgrp.co")).toEqual({ path: "", utm: {} });
    expect(leadSource(null, "aegisgrp.co")).toEqual({ path: "", utm: {} });
  });

  it("giữ mã UUID của trình duyệt, tạo mới khi mã sai dạng", () => {
    expect(leadId(lead.id)).toBe(lead.id);
    expect(leadId("abc")).toMatch(/^[0-9a-f-]{36}$/);
    expect(leadId(undefined)).not.toBe(leadId(undefined));
  });
});

describe("quy tắc gửi (không báo thành công giả)", () => {
  it("email nhận, Slack nhận → thành công; Slack được gửi SAU khi trả lời", async () => {
    const calls = fakeFetch({ email: 200, slack: 200 });
    const later = deferred();
    const result = await deliverLead(lead, later.defer);
    expect(result).toEqual({ ok: true });
    expect(calls.map((c) => c.sink)).toEqual(["email"]);
    await later.run();
    expect(calls.map((c) => c.sink)).toEqual(["email", "slack"]);
    expect(JSON.stringify(calls[1].body)).toContain("Email: đã gửi");
  });

  it("email nhận, Slack lỗi → vẫn thành công, lỗi chỉ ghi log", async () => {
    fakeFetch({ email: 200, slack: 400 });
    const later = deferred();
    expect(await deliverLead(lead, later.defer)).toEqual({ ok: true });
    await later.run();
    expect(console.error).toHaveBeenCalled();
  });

  it("email lỗi, Slack nhận → báo lỗi gửi, Slack giữ bản duy nhất", async () => {
    const calls = fakeFetch({ email: 400, slack: 200 });
    const later = deferred();
    const result = await deliverLead(lead, later.defer);
    expect(result).toEqual({ ok: false, code: "DELIVERY_FAILED", rescued: true });
    expect(later.tasks).toHaveLength(0);
    expect(JSON.stringify(calls.at(-1)?.body)).toContain("bản duy nhất");
  });

  it("cả hai lỗi → báo lỗi gửi, không nơi nào nhận", async () => {
    fakeFetch({ email: 400, slack: 400 });
    expect(await deliverLead(lead, deferred().defer)).toEqual({ ok: false, code: "DELIVERY_FAILED", rescued: false });
  });

  it("nơi nhận chính chưa cấu hình → NOT_CONFIGURED, không gọi mạng dù Slack có sẵn", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    const calls = fakeFetch({ email: 200, slack: 200 });
    expect(isLeadDeliveryConfigured()).toBe(false);
    expect(await deliverLead(lead, deferred().defer)).toEqual({ ok: false, code: "NOT_CONFIGURED", rescued: false });
    expect(calls).toHaveLength(0);
  });

  it("đặt Slack làm nơi nhận chính thì form gửi được khi chưa có email", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    vi.stubEnv("LEAD_PRIMARY_SINK", "slack");
    const calls = fakeFetch({ email: 200, slack: 200 });
    expect(isLeadDeliveryConfigured()).toBe(true);
    expect(await deliverLead(lead, deferred().defer)).toEqual({ ok: true });
    expect(calls.map((c) => c.sink)).toEqual(["slack"]);
    expect(JSON.stringify(calls[0].body)).toContain("Email: chưa cấu hình");
  });

  it("webhook Slack sai dạng thì coi như chưa cấu hình", async () => {
    vi.stubEnv("SLACK_LEADS_WEBHOOK_URL", "https://example.com/hook");
    const calls = fakeFetch({ email: 200, slack: 200 });
    const later = deferred();
    await deliverLead(lead, later.defer);
    await later.run();
    expect(calls.map((c) => c.sink)).toEqual(["email"]);
  });

  it("lỗi 5xx được thử lại một lần; lỗi 4xx thì không", async () => {
    const calls = fakeFetch({ email: 503, slack: 400 });
    await deliverLead(lead, deferred().defer);
    expect(calls.filter((c) => c.sink === "email")).toHaveLength(2);
    expect(calls.filter((c) => c.sink === "slack")).toHaveLength(1);
  });

  it("không ghi địa chỉ webhook ra log", async () => {
    fakeFetch({ email: 500, slack: 500 });
    await deliverLead(lead, deferred().defer);
    const logged = vi.mocked(console.error).mock.calls.flat().join(" ");
    expect(logged).not.toContain("hooks.slack.com");
    expect(logged).not.toContain(lead.contact);
  });
});

describe("giới hạn tần suất", () => {
  it("trong bộ nhớ: cho qua tới giới hạn rồi chặn", async () => {
    const key = `test:${Math.random()}`;
    expect(await rateLimit(key, 2, 60_000)).toBe(true);
    expect(await rateLimit(key, 2, 60_000)).toBe(true);
    expect(await rateLimit(key, 2, 60_000)).toBe(false);
  });

  it("Upstash: dùng số đếm của kho chung", async () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://kho.example");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "t");
    let count = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json([{ result: (count += 1) }, { result: 1 }])),
    );
    expect(await rateLimit("k", 1, 60_000)).toBe(true);
    expect(await rateLimit("k", 1, 60_000)).toBe(false);
  });

  it("Upstash lỗi: quay về đếm trong bộ nhớ, không chặn oan", async () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://kho.example");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "t");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(null, { status: 500 })),
    );
    expect(await rateLimit(`fallback:${Math.random()}`, 1, 60_000)).toBe(true);
  });
});
