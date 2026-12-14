// Kiểm tra các công cụ Marketing (Chi phí đội Marketing, Kế hoạch Marketing 30 ngày) và báo cáo gửi qua email trên bản build production.
// Được gọi từ scripts/qa-demo3.mjs (pnpm qa <url>) và từ scripts/qa-tools.mjs khi chạy riêng.
//
// Bài này KHÔNG gọi AI thật và KHÔNG gửi email thật:
// - cổng /api/tools/plan và /api/tools/report được CHẶN ở trình duyệt và trả lời mẫu, để kiểm giao diện ở từng trạng thái;
//   phần máy chủ của hai cổng (gọi model, kiểm đầu ra, lưu, gửi) do tests/tools-server.test.ts kiểm bằng model và dịch vụ giả;
// - cổng thật chỉ được gọi với dữ liệu sai, bị từ chối trước bước gọi AI hoặc gửi email.
//
// "Kế hoạch Marketing" chỉ mở khi bản build có khoá AI (OPENAI_API_KEY hoặc AI_GATEWAY_API_KEY) + kho Upstash; nút "Gửi báo cáo qua email" chỉ có khi thêm
// RESEND_API_KEY + CONTACT_FROM_EMAIL. Thử trên máy với kho giả lập:
//   node scripts/mock-upstash.mjs 3313
//   UPSTASH_REDIS_REST_URL=http://localhost:3313 UPSTASH_REDIS_REST_TOKEN=khoa-kho-tren-may AI_GATEWAY_API_KEY=khoa-thu
//   RESEND_API_KEY=khoa-thu CONTACT_FROM_EMAIL="Aegis <thu@example.com>" NEXT_PUBLIC_SITE_URL=http://localhost:3311 pnpm build   (rồi pnpm start với cùng các biến)
// Thêm QA_STORE_URL + QA_STORE_TOKEN (địa chỉ và khoá của kho giả lập) khi chạy bài QA để bài tự đặt báo cáo mẫu vào kho
// và mở trang báo cáo thật. Không bao giờ trỏ hai biến này vào kho thật.
import { devices } from "playwright";

const COST = { vi: "/cong-cu/chi-phi-doi-marketing", en: "/en/free-tools/team-cost" };
const PLAN = { vi: "/cong-cu/ke-hoach-marketing", en: "/en/free-tools/marketing-growth" };
const REPORT = { vi: "/bao-cao", en: "/en/report" };
const TEXT = {
  vi: { done: "Đã nhận yêu cầu.", sent: "Đã gửi liên kết.", missing: "đã hết hạn hoặc không tồn tại", ai: "do AI soạn" },
  en: { done: "Request received.", sent: "Link sent.", missing: "has expired or does not exist", ai: "drafted by AI" },
};

/** Kế hoạch mẫu đúng khuôn plan-v1 (không số liệu, không tên riêng) */
const samplePlan = (lang) => ({
  goal: lang === "vi" ? "Có thêm người đăng ký kiểm tra đầu vào." : "Get more people to book a placement test.",
  channel: { name: lang === "vi" ? "Trang mạng xã hội của trung tâm" : "The school's social page", reason: lang === "vi" ? "Doanh nghiệp cho biết phụ huynh thường dùng kênh này." : "You reported that parents usually use this channel." },
  experiments: [1, 2, 3].map((n) => ({
    title: lang === "vi" ? `Thử nghiệm mẫu ${n}` : `Sample experiment ${n}`,
    action: lang === "vi" ? "Đăng hai bài kể lại một buổi học." : "Publish two posts that describe a lesson.",
    measure: lang === "vi" ? "Đếm số tin nhắn hỏi về lớp trong tuần." : "Count the messages asking about classes that week.",
  })),
  capture: lang === "vi" ? "Ghi tên và số điện thoại của người hỏi vào một bảng tính dùng chung." : "Record the name and phone number of each enquiry in a shared sheet.",
  weeks: [1, 2, 3, 4].map((n) => ({
    focus: lang === "vi" ? `Trọng tâm mẫu của tuần ${n}` : `Sample focus for week ${n}`,
    tasks: [
      { task: lang === "vi" ? "Viết và đăng ba bài." : "Write and publish three posts.", owner: lang === "vi" ? "Người phụ trách nội dung" : "Content owner", done: lang === "vi" ? "Ba bài đã đăng." : "Three posts are live." },
      { task: lang === "vi" ? "Trả lời mọi tin nhắn trong ngày." : "Reply to every message the same day.", owner: lang === "vi" ? "Người trực trang" : "Page moderator", done: lang === "vi" ? "Không còn tin nhắn chưa trả lời." : "No unanswered messages remain." },
    ],
  })),
  resources: lang === "vi" ? ["Một người viết nội dung", "Một người trả lời tin nhắn"] : ["One content writer", "One person replying to messages"],
  assumptions: lang === "vi" ? ["Doanh nghiệp dành được vài giờ mỗi tuần cho việc này."] : ["You can give this a few hours each week."],
});
const planInput = { stage: "starting", brand: "Lớp Học Mẫu", industry: "Trung tâm ngoại ngữ", market: "Đà Nẵng", audience: "Phụ huynh có con học tiểu học", product: "Khoá tiếng Anh thiếu nhi", goal: "Có thêm người đăng ký kiểm tra đầu vào", details: ["Một giáo viên viết bài", "", ""], budget: "" };
const costInput = {
  scope: { articles: { qty: 8, inhouse: true, outsource: true }, videos: { qty: 4, inhouse: true, outsource: true } },
  inhouse: { roles: [{ name: "Nội dung", monthly: 100, share: 50 }, { name: "Thiết kế", monthly: 200, share: 100 }], tools: 10, management: null, hiring: null },
  outsource: { fee: 300, internal: 20, extra: null, tools: null },
};

export async function runMoreToolsQa({ browser, baseUrl, check, planLive, seoSample = null }) {
  const skipIntro = (ctx) => ctx.addInitScript(() => sessionStorage.setItem("aegis-d3-intro", "1"));
  const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  const post = (ctx, url, data, headers = {}) => ctx.request.post(baseUrl + url, { data, headers: { "Content-Type": "application/json", ...headers } });
  const json = (res) => res.json().catch(() => ({}));
  const action = (page, id) => page.locator(`.d3-tool-result:visible [data-tool-action="${id}"]`);
  const fulfill = (route, status, body) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
  const watch = (page) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    // Lỗi 502 là trả lời mẫu mà bài này cố ý dựng cho các cổng bị chặn, không phải lỗi của trang
    page.on("console", (m) => m.type() === "error" && !/status of 502/.test(m.text()) && errors.push(m.text()));
    return errors;
  };

  /* 0. Trạng thái của hai cổng trên bản đang chạy (chỉ gửi dữ liệu sai: không gọi AI, không gửi email) */
  const api = await browser.newContext();
  const probe = await post(api, "/api/tools/report", { tool: "cost", lang: "vi", email: "khong-phai-email", cost: {}, website: "", elapsedMs: 5000 });
  const reportLive = probe.status() !== 503;
  console.log(`Gửi báo cáo qua email: ${reportLive ? "đang bật" : "đang tắt (bản build không có Upstash / RESEND_API_KEY / CONTACT_FROM_EMAIL)"}`);
  if (reportLive) {
    check("[cổng báo cáo] email sai dạng → 422 INVALID_EMAIL, không lưu và không gửi gì", probe.status() === 422 && (await json(probe)).code === "INVALID_EMAIL");
    const empty = await post(api, "/api/tools/report", { tool: "cost", lang: "vi", email: "thu@example.com", cost: {}, website: "", elapsedMs: 5000 });
    const forged = await post(api, "/api/tools/report", { tool: "plan", lang: "vi", email: "thu@example.com", plan: { input: planInput, plan: samplePlan("vi"), sig: "chu-ky-gia" }, website: "", elapsedMs: 5000 });
    check("[cổng báo cáo] bảng tính rỗng hoặc kế hoạch không có chữ ký của máy chủ → 422 BAD_REPORT", empty.status() === 422 && (await json(empty)).code === "BAD_REPORT" && forged.status() === 422 && (await json(forged)).code === "BAD_REPORT", `${empty.status()} ${forged.status()}`);
  } else {
    check("[cổng báo cáo] chưa cấu hình: trả NOT_CONFIGURED, không báo thành công giả", (await json(probe)).code === "NOT_CONFIGURED");
  }
  const crossReport = await post(api, "/api/tools/report", { tool: "cost" }, { Origin: "https://trang-la.example" });
  const crossPlan = await post(api, "/api/tools/plan", { input: planInput }, { Origin: "https://trang-la.example" });
  check("[cổng công cụ] cổng kế hoạch và cổng báo cáo từ chối yêu cầu từ website khác (403)", crossReport.status() === 403 && crossPlan.status() === 403, `${crossReport.status()} ${crossPlan.status()}`);
  const thin = await post(api, "/api/tools/plan", { lang: "vi", input: { ...planInput, goal: "" }, website: "", elapsedMs: 20000 });
  if (planLive) check("[cổng kế hoạch] thiếu mục tiêu → 422 VALIDATION, từ chối trước khi gọi AI", thin.status() === 422 && (await json(thin)).code === "VALIDATION", String(thin.status()));
  else check("[cổng kế hoạch] chưa có khoá AI hoặc kho đếm: trang ẩn (404) và cổng trả NOT_CONFIGURED", thin.status() === 503 && (await json(thin)).code === "NOT_CONFIGURED", String(thin.status()));
  const robots = await (await api.request.get(`${baseUrl}/robots.txt`)).text();
  const sitemap = await (await api.request.get(`${baseUrl}/sitemap.xml`)).text();
  check("[báo cáo] robots.txt chặn /bao-cao/ và /en/report/, sitemap không có trang báo cáo", robots.includes("/bao-cao/") && robots.includes("/en/report/") && !/bao-cao|\/report/.test(sitemap));
  await api.close();

  /* 1. Chi phí đội Marketing */
  for (const [name, options, lang] of [
    ["desktop", { viewport: { width: 1440, height: 900 } }, "vi"],
    ["mobile", { ...devices["iPhone 13"] }, "en"],
  ]) {
    const tag = `[chi phí ${name} ${lang}]`;
    const t = TEXT[lang];
    const ctx = await browser.newContext(options);
    await skipIntro(ctx);
    const page = await ctx.newPage();
    const errors = watch(page);
    await page.goto(baseUrl + COST[lang], { waitUntil: "networkidle" });
    const form = page.locator("form.d3-tool-form:visible");
    const submit = form.locator('button[type="submit"]');
    const result = page.locator(".d3-tool-result:visible");
    const field = (suffix) => form.locator(`input[id$="${suffix}"]`);

    const preset = await form.evaluate((el) => [...el.querySelectorAll('input[type="text"]')].filter((input) => input.value !== "").length);
    check(`${tag} bảng tính không có con số nào đặt sẵn`, preset === 0, String(preset));

    await submit.click();
    await form.locator('[role="alert"]').waitFor();
    check(`${tag} chưa nhập chi phí: nhắc nhập, không ra kết quả`, (await result.count()) === 0);

    // Số trừu tượng để kiểm phép tính: nội bộ 100×50% + 200×100% + 10 = 260; thuê ngoài 300 + 20 = 320; chênh 60
    await field("-scope-articles").fill("8");
    await field("-scope-videos").fill("4");
    await field("-role-0-name").fill("Nội dung");
    await field("-role-0-monthly").fill("100");
    await field("-role-0-share").fill("50");
    await form.locator(".d3-tool-part").nth(1).locator("button.d3-tool-link").last().click(); // Thêm vai trò
    await field("-role-1-monthly").fill("200");
    await field("-role-1-share").fill("100");
    await field("-in-tools").fill("10");
    await field("-fee").fill("300");
    await field("-internal").fill("20");
    await submit.click();
    await result.waitFor();
    const totals = await result.locator(".d3-cost-total strong").allTextContents();
    const diff = (await result.locator('[data-cost-diff="inhouse"]').innerText().catch(() => "")) ?? "";
    const gaps = await result.locator("[data-cost-gaps] li").count();
    check(`${tag} đủ dữ liệu: tổng 260 và 320, nội bộ thấp hơn 60, bốn khoản để trống được nêu là giả định còn thiếu`, totals.join(",") === "260,320" && /\b60\b/.test(diff) && gaps === 4, JSON.stringify({ totals, diff: diff.slice(0, 80), gaps }));
    check(`${tag} trang kết quả không tràn ngang`, (await overflow(page)) <= 0);

    await page.reload({ waitUntil: "networkidle" });
    check(`${tag} tải lại trang: kết quả còn nguyên trong phiên`, (await result.locator(".d3-cost-total strong").allTextContents()).join(",") === "260,320");

    await page.emulateMedia({ media: "print" });
    const print = await page.evaluate(() => {
      const shown = (sel) => [...document.querySelectorAll(sel)].filter((el) => el.getClientRects().length > 0).length;
      return { header: shown(".d2-top"), footer: shown(".d2-footer"), actions: shown(".d3-tool-actions"), result: shown(".d3-tool-result") };
    });
    await page.emulateMedia({ media: "screen" });
    check(`${tag} bản in: chỉ còn kết quả`, print.header === 0 && print.footer === 0 && print.actions === 0 && print.result === 1, JSON.stringify(print));

    // Gửi báo cáo qua email: chỉ có nút khi máy chủ đã bật; cổng bị chặn ở trình duyệt nên không có email thật nào được gửi
    const reportButton = action(page, "report");
    if (!reportLive) {
      check(`${tag} gửi báo cáo qua email chưa bật: không có nút, vẫn in hoặc lưu PDF được`, (await reportButton.count()) === 0 && (await action(page, "print").count()) === 1);
    } else {
      let calls = 0;
      await page.route("**/api/tools/report", async (route) => {
        calls += 1;
        const body = route.request().postDataJSON();
        const valid = body.tool === "cost" && body.email === "thu@example.com" && body.cost?.outsource?.fee === 300 && body.cost?.inhouse?.roles?.length === 2 && body.website === "" && typeof body.elapsedMs === "number";
        if (calls === 1) return fulfill(route, 502, { ok: false, code: "DELIVERY_FAILED" });
        return fulfill(route, valid ? 200 : 400, valid ? { ok: true } : { ok: false, code: "BAD_REQUEST" });
      });
      await reportButton.click();
      const ask = page.locator("form[data-tool-report]:visible");
      await ask.locator('input[name="email"]').fill("thu@example.com");
      await ask.locator('button[type="submit"]').click();
      await ask.locator('[role="alert"]').waitFor();
      check(`${tag} gửi báo cáo: máy chủ báo lỗi → hiện lỗi, giữ email đã nhập, không báo đã gửi`, (await ask.locator('input[name="email"]').inputValue()) === "thu@example.com" && (await page.locator(".d3-tool-done:visible").count()) === 0);
      await ask.locator('button[type="submit"]').click();
      await page.locator(".d3-tool-done:visible").waitFor();
      check(`${tag} gửi báo cáo: máy chủ nhận → báo "đã gửi liên kết" kèm đúng email`, ((await page.locator(".d3-tool-done:visible").innerText()) ?? "").includes(t.sent) && ((await page.locator(".d3-tool-done:visible").innerText()) ?? "").includes("thu@example.com") && calls === 2);
      await page.unroute("**/api/tools/report");
    }

    // Yêu cầu báo giá: chỉ khối lượng được gửi, không có con số chi phí
    await action(page, "book").click();
    const book = page.locator("form.d3-tool-book:visible");
    await book.waitFor();
    const send = book.locator('button[type="submit"]');
    if (await send.isDisabled()) {
      check(`${tag} báo giá: kênh nhận chưa cấu hình → nút khoá, có ghi chú "chờ kết nối"`, (await book.locator('[role="note"]').count()) === 1);
    } else {
      let seen = null;
      await page.route("**/api/contact", async (route) => {
        seen = route.request().postDataJSON();
        const valid = seen.kind === "tool" && seen.tool === "cost" && seen.cost?.scope?.articles?.qty === 8 && !("inhouse" in (seen.cost ?? {})) && !("outsource" in (seen.cost ?? {}));
        return fulfill(route, valid ? 200 : 400, valid ? { ok: true } : { ok: false, code: "BAD_REQUEST" });
      });
      await book.locator('input[name="name"]').fill("Nguyễn Văn Thử");
      await book.locator('input[name="contact"]').fill("thu@example.com");
      await send.click();
      await page.locator(".d3-tool-done:visible").waitFor();
      check(`${tag} báo giá: báo "đã nhận yêu cầu", chỉ gửi khối lượng và không gửi con số chi phí nào`, ((await page.locator(".d3-tool-done:visible").innerText()) ?? "").includes(t.done) && !/"(fee|monthly|tools)"/.test(JSON.stringify(seen)), JSON.stringify(seen?.cost ?? null).slice(0, 160));
      await page.unroute("**/api/contact");
    }

    // Khối lượng hai bên lệch nhau: ẩn con số chênh lệch, vẫn có tổng từng bên
    await action(page, "edit").click();
    await form.waitFor();
    await form.locator('[data-cost-scope="videos"] label.d3-tool-choice').last().click(); // bỏ "thuê ngoài đảm nhận"
    await submit.click();
    await result.waitFor();
    check(`${tag} khối lượng hai bên chưa bằng nhau: ẩn con số chênh lệch, nêu lý do, vẫn có tổng từng bên`, (await result.locator("[data-cost-diff]").count()) === 0 && (await result.locator("[data-cost-blocked] li").count()) === 1 && (await result.locator(".d3-cost-total strong").allTextContents()).join(",") === "260,320");

    await action(page, "restart").click();
    await form.waitFor();
    const cleared = await form.evaluate((el) => [...el.querySelectorAll('input[type="text"]')].filter((input) => input.value !== "").length);
    check(`${tag} làm lại từ đầu: bảng tính trống`, cleared === 0, String(cleared));
    check(`${tag} không lỗi console`, errors.length === 0, errors.slice(0, 3).join(" | "));
    await ctx.close();
  }

  /* 2. Kế hoạch Marketing 30 ngày (chỉ khi công cụ đang mở) */
  if (planLive) {
    for (const [name, options, lang] of [
      ["desktop", { viewport: { width: 1440, height: 900 } }, "vi"],
      ["mobile", { ...devices["iPhone 13"] }, "en"],
    ]) {
      const tag = `[kế hoạch ${name} ${lang}]`;
      const t = TEXT[lang];
      const ctx = await browser.newContext(options);
      await skipIntro(ctx);
      const page = await ctx.newPage();
      const errors = watch(page);
      await page.goto(baseUrl + PLAN[lang], { waitUntil: "networkidle" });
      const form = page.locator('form[data-plan-step="form"]:visible');
      const confirm = page.locator('form[data-plan-step="confirm"]:visible');
      const result = page.locator(".d3-tool-result:visible");
      const fill = (suffix, value) => form.locator(`[id$="${suffix}"]`).fill(value);

      await form.locator('button[type="submit"]').click();
      const missing = (await form.locator("[data-plan-missing]").innerText().catch(() => "")) ?? "";
      check(`${tag} chưa nhập gì: báo còn 7 mục bắt buộc, không sang bước xác nhận`, /7/.test(missing) && (await confirm.count()) === 0, missing.slice(0, 80));

      await fill("-brand", planInput.brand);
      await fill("-industry", planInput.industry);
      await fill("-market", planInput.market);
      await fill("-audience", planInput.audience);
      await fill("-product", planInput.product);
      await fill("-goal", planInput.goal);
      check(`${tag} chưa chọn giai đoạn thì chưa hiện ba câu hỏi theo nhánh`, (await form.locator('[id*="-detail-"]').count()) === 0);
      await form.locator("[data-plan-stage] label.d3-tool-choice").first().click();
      check(`${tag} chọn giai đoạn: hiện đúng ba câu hỏi của nhánh đó`, (await form.locator('[id*="-detail-"]').count()) === 3);
      await fill("-detail-0", planInput.details[0]);
      await form.locator('button[type="submit"]').click();
      await confirm.waitFor();
      check(`${tag} bước xác nhận: mục tiêu hiện lại để sửa, kèm tóm tắt thông tin đã nhập`, (await confirm.locator('[id$="-confirm-goal"]').inputValue()) === planInput.goal && (await confirm.locator(".d3-plan-summary > div").count()) === 6);

      let calls = 0;
      let sent = null;
      await page.route("**/api/tools/plan", async (route) => {
        calls += 1;
        sent = route.request().postDataJSON();
        if (calls === 1) return fulfill(route, 502, { ok: false, code: "AI_REJECTED" });
        const valid = sent.lang === lang && sent.input?.brand === planInput.brand && sent.input?.stage === "starting" && sent.input?.details?.[0] === planInput.details[0] && sent.website === "" && typeof sent.elapsedMs === "number";
        return fulfill(route, valid ? 200 : 400, valid ? { ok: true, input: sent.input, plan: samplePlan(lang), ...(reportLive ? { sig: "chu-ky-thu" } : {}) } : { ok: false, code: "BAD_REQUEST" });
      });
      await confirm.locator('button[type="submit"]').click();
      await confirm.locator('[data-plan-error="AI_REJECTED"]').waitFor();
      check(`${tag} kế hoạch bị loại ở bước kiểm: báo lỗi, giữ nguyên thông tin, không hiện kế hoạch thay`, (await result.count()) === 0 && (await confirm.locator('[id$="-confirm-goal"]').inputValue()) === planInput.goal);
      await confirm.locator('button[type="submit"]').click();
      await result.waitFor();
      const shape = { experiments: await result.locator("[data-plan-experiment]").count(), weeks: await result.locator("[data-plan-week]").count(), ai: ((await result.locator("[data-plan-ai]").innerText()) ?? "").includes(t.ai) };
      check(`${tag} kế hoạch: ghi rõ do AI soạn, một kênh ưu tiên, ba thử nghiệm, bốn tuần`, shape.ai && shape.experiments === 3 && shape.weeks === 4 && (await result.locator(".d3-plan-channel").count()) === 1, JSON.stringify(shape));
      check(`${tag} trang kết quả không tràn ngang`, (await overflow(page)) <= 0);

      await page.reload({ waitUntil: "networkidle" });
      check(`${tag} tải lại trang: kế hoạch còn nguyên trong phiên, không gọi lại AI`, (await result.locator("[data-plan-week]").count()) === 4 && calls === 2);
      await page.unroute("**/api/tools/plan");

      if (reportLive) {
        let body = null;
        await page.route("**/api/tools/report", async (route) => {
          body = route.request().postDataJSON();
          const valid = body.tool === "plan" && body.plan?.sig === "chu-ky-thu" && body.plan?.plan?.weeks?.length === 4 && body.plan?.input?.brand === planInput.brand;
          return fulfill(route, valid ? 200 : 400, valid ? { ok: true } : { ok: false, code: "BAD_REPORT" });
        });
        await action(page, "report").click();
        const ask = page.locator("form[data-tool-report]:visible");
        await ask.locator('input[name="email"]').fill("thu@example.com");
        await ask.locator('button[type="submit"]').click();
        await page.locator(".d3-tool-done:visible").waitFor();
        check(`${tag} gửi báo cáo: gửi kèm đúng kế hoạch và chữ ký máy chủ đã cấp`, ((await page.locator(".d3-tool-done:visible").innerText()) ?? "").includes(t.sent));
        await page.unroute("**/api/tools/report");
      } else {
        check(`${tag} gửi báo cáo qua email chưa bật: không có nút`, (await action(page, "report").count()) === 0);
      }

      await action(page, "book").click();
      const book = page.locator("form.d3-tool-book:visible");
      await book.waitFor();
      const send = book.locator('button[type="submit"]');
      if (await send.isDisabled()) {
        check(`${tag} yêu cầu: kênh nhận chưa cấu hình → nút khoá, có ghi chú "chờ kết nối"`, (await book.locator('[role="note"]').count()) === 1);
      } else {
        let seen = null;
        await page.route("**/api/contact", async (route) => {
          seen = route.request().postDataJSON();
          const valid = seen.kind === "tool" && seen.tool === "plan" && seen.plan?.brand === planInput.brand && !("weeks" in (seen.plan ?? {})) && !JSON.stringify(seen).includes(samplePlan(lang).capture);
          return fulfill(route, valid ? 200 : 400, valid ? { ok: true } : { ok: false, code: "BAD_REQUEST" });
        });
        await book.locator('input[name="name"]').fill("Nguyễn Văn Thử");
        await book.locator('input[name="contact"]').fill("thu@example.com");
        await send.click();
        await page.locator(".d3-tool-done:visible").waitFor();
        check(`${tag} yêu cầu: báo "đã nhận yêu cầu", gửi thông tin đã nhập và không gửi bản kế hoạch`, ((await page.locator(".d3-tool-done:visible").innerText()) ?? "").includes(t.done));
        await page.unroute("**/api/contact");
      }

      await action(page, "edit").click();
      await form.waitFor();
      check(`${tag} sửa thông tin: bảng nhập còn nguyên dữ liệu`, (await form.locator('[id$="-brand"]').inputValue()) === planInput.brand);
      await form.locator('button[type="submit"]').click();
      await confirm.waitFor();
      await confirm.locator("button.d2-btn-line").click(); // quay lại sửa
      await form.waitFor();
      await page.reload({ waitUntil: "networkidle" });
      await action(page, "restart").click();
      await form.waitFor();
      check(`${tag} làm lại từ đầu: bảng nhập trống`, (await form.locator('[id$="-brand"]').inputValue()) === "" && (await form.locator("input:checked").count()) === 0);
      check(`${tag} không lỗi console`, errors.length === 0, errors.slice(0, 3).join(" | "));
      await ctx.close();
    }
  }

  /* 3. Trang báo cáo riêng */
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await skipIntro(ctx);
    const page = await ctx.newPage();
    const errors = watch(page);
    const meta = () =>
      page.evaluate(() => ({
        robots: document.querySelector('meta[name="robots"]')?.content ?? "",
        referrer: document.querySelector('meta[name="referrer"]')?.content ?? "",
        canonical: document.querySelector('link[rel="canonical"]')?.getAttribute("href") ?? "",
        // Mã đo lường (nếu có) không được chạy lệnh cấu hình ở trang báo cáo: địa chỉ trang chứa mã báo cáo
        ga: (window.dataLayer ?? []).some((entry) => entry && entry[0] === "config"),
      }));

    for (const lang of ["vi", "en"]) {
      for (const id of ["A".repeat(24), "sai-ma"]) {
        const res = await page.goto(`${baseUrl}${REPORT[lang]}/${id}`, { waitUntil: "networkidle" });
        await page.locator('[data-report="missing"]:visible').waitFor();
        const m = await meta();
        const text = await page.locator('[data-report="missing"]:visible').innerText();
        check(`[báo cáo ${lang}] mã không có (${id.length} ký tự): nói rõ báo cáo hết hạn hoặc không tồn tại, trang noindex, không gửi Referer`, res?.status() === 200 && text.includes(TEXT[lang].missing) && /noindex/.test(m.robots) && m.referrer === "no-referrer" && m.canonical === "" && !m.ga, JSON.stringify(m));
      }
    }

    const storeUrl = process.env.QA_STORE_URL;
    const storeToken = process.env.QA_STORE_TOKEN;
    if (reportLive && storeUrl && storeToken) {
      const seed = async (data, lang = "vi") => {
        const id = Array.from({ length: 24 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789"[Math.floor(Math.random() * 55)]).join("");
        const res = await fetch(storeUrl, { method: "POST", headers: { Authorization: `Bearer ${storeToken}`, "Content-Type": "application/json" }, body: JSON.stringify(["SET", `report:${id}`, JSON.stringify({ v: 1, lang, createdAt: new Date().toISOString(), data }), "EX", 600]) });
        if (!res.ok) throw new Error(`không đặt được báo cáo mẫu vào kho giả lập: ${res.status}`);
        return id;
      };
      const open = async (lang, id, tool) => {
        await page.goto(`${baseUrl}${REPORT[lang]}/${id}`, { waitUntil: "networkidle" });
        await page.locator(`[data-report="${tool}"]:visible`).waitFor();
        return page.locator(".d3-tool-result:visible");
      };

      const cost = await open("vi", await seed({ tool: "cost", cost: costInput }), "cost");
      const m = await meta();
      check("[báo cáo] chi phí: dựng lại đúng tổng 260 và 320 từ bản lưu, có ngày lưu và ngày hết hạn, trang noindex", (await cost.locator(".d3-cost-total strong").allTextContents()).join(",") === "260,320" && (await page.locator("header[data-report] .d3-tool-hint").count()) === 2 && /noindex/.test(m.robots) && m.referrer === "no-referrer");
      check("[báo cáo] trang báo cáo chỉ có nút in và nút chạy lại công cụ: không có form đặt lịch hay form xin email", (await page.locator("[data-tool-action]:visible").count()) === 0 && (await cost.locator(".d3-tool-actions button").count()) === 1 && (await cost.locator(".d3-tool-actions a").count()) === 1);

      const answers = Object.fromEntries(Array.from({ length: 15 }, (_, i) => [`q${String(i + 1).padStart(2, "0")}`, 2]));
      const tech = await open("en", await seed({ tool: "tech", tech: { industry: "", size: null, goal: null, answers, tasks: [{ name: "Report", minutes: 15, times: 80, people: 1, ratio: 60 }], reviewHours: 2 } }, "en"), "tech");
      check("[báo cáo] kiểm tra công nghệ: chấm lại từ câu trả lời đã lưu (10 giờ, 100 điểm), không có số tiền", (await tech.locator(".d3-tool-score strong").allTextContents()).join(",") === "10,100" && !(await tech.innerText()).includes("750"));

      const plan = await open("vi", await seed({ tool: "plan", input: planInput, plan: samplePlan("vi") }), "plan");
      check("[báo cáo] kế hoạch Marketing: đủ ba thử nghiệm, bốn tuần và ghi chú do AI soạn", (await plan.locator("[data-plan-experiment]").count()) === 3 && (await plan.locator("[data-plan-week]").count()) === 4 && (await plan.locator("[data-plan-ai]").count()) === 1);

      if (seoSample) {
        const seo = await open("vi", await seed({ tool: "seo", summary: seoSample.summary }), "seo");
        check("[báo cáo] kiểm tra website: bản tóm tắt có chữ ký của máy chủ, trang báo cáo dựng lại điểm 94, sáu dòng chưa đạt và khối tốc độ; mục chuyên sâu dẫn tới trang liên hệ", typeof seoSample.sig === "string" && (await seo.locator(".d3-seo-ring-label strong").allTextContents()).join(",") === "94" && (await seo.locator('.d3-seo-check[data-status="fail"]').count()) === 6 && (await seo.locator("[data-seo-speed]").count()) === 1 && (await seo.locator("[data-seo-deep] a.d2-btn").count()) === 4);
      }

      const phone = await browser.newContext({ ...devices["iPhone 13"] });
      await skipIntro(phone);
      const small = await phone.newPage();
      await small.goto(`${baseUrl}${REPORT.vi}/${await seed({ tool: "plan", input: planInput, plan: samplePlan("vi") })}`, { waitUntil: "networkidle" });
      await small.locator('[data-report="plan"]:visible').waitFor();
      check("[báo cáo mobile] trang báo cáo không tràn ngang", (await overflow(small)) <= 0);
      await phone.close();
    } else if (reportLive) {
      console.log("(bỏ qua phần mở báo cáo mẫu: đặt QA_STORE_URL + QA_STORE_TOKEN trỏ vào kho giả lập để chạy)");
    }
    check("[báo cáo] không lỗi trang", errors.length === 0, errors.slice(0, 3).join(" | "));
    await ctx.close();
  }
}
