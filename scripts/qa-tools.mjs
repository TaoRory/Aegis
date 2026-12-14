// Kiểm tra các công cụ miễn phí của website chính trên bản build production.
// Được gọi từ scripts/qa-demo3.mjs (pnpm qa <url>); chạy riêng: node scripts/qa-tools.mjs http://localhost:3311
//
// "Kiểm tra website" chỉ mở khi bản build có SEO_TOOL_URL + SEO_TOOL_TOKEN. Thử trên máy bằng máy chủ giả lập:
//   node scripts/mock-seo-tool.mjs 3312
//   SEO_TOOL_URL=http://localhost:3312 SEO_TOOL_TOKEN=khoa-thu-tren-may pnpm build   (rồi pnpm start với cùng hai biến)
// Form đặt lịch: kênh nhận chưa cấu hình thì kiểm trạng thái "chờ kết nối"; đã cấu hình thì cổng /api/contact được CHẶN ở trình duyệt
// và trả lời mẫu, nên bài QA không bao giờ gửi lead thật.
// Lưu ý: cổng kiểm tra giới hạn 6 lượt / 10 phút cho mỗi IP; chạy lại bài này trên cùng một máy chủ thì khởi động lại máy chủ trước.
import { pathToFileURL } from "node:url";

import { chromium, devices } from "playwright";

const HUB = { vi: "/cong-cu", en: "/en/free-tools" };
const HOME = { vi: "/", en: "/en" };
const TECH = { vi: "/cong-cu/kiem-tra-cong-nghe", en: "/en/free-tools/technology-check" };
const SEO = { vi: "/cong-cu/kiem-tra-website", en: "/en/free-tools/seo-audit" };
const COST = { vi: "/cong-cu/chi-phi-doi-marketing", en: "/en/free-tools/team-cost" };
const PLAN = { vi: "/cong-cu/ke-hoach-marketing", en: "/en/free-tools/marketing-growth" };
const TEXT = {
  vi: { money: "750.000", noScore: "Chưa đủ dữ liệu", noTasks: "Chưa khai công việc", done: "Đã nhận yêu cầu.", clean: "Trang đạt các phép kiểm đã đo.", unreadable: "chưa đọc được trang", partial: "Kết quả một phần" },
  en: { money: "750,000", noScore: "not enough data", noTasks: "No repetitive tasks", done: "Request received.", clean: "The page passed every check", unreadable: "could not read this page", partial: "Partial result" },
};

export async function runToolsQa({ browser, baseUrl, check, seoLive, planLive = false }) {
  const skipIntro = (ctx) => ctx.addInitScript(() => sessionStorage.setItem("aegis-d3-intro", "1"));
  // Danh mục: Kiểm tra công nghệ và Chi phí đội Marketing luôn mở; Kiểm tra website và Kế hoạch Marketing mở theo cấu hình máy chủ.
  // Trang chủ: ba lối (Website, Marketing, Công nghệ); lối Website ẩn khi công cụ của nó chưa mở.
  const expected = 2 + (seoLive ? 1 : 0) + (planLive ? 1 : 0);
  const expectedHome = seoLive ? 3 : 2;
  let seoSample = null;
  const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  const post = (ctx, url, data, headers = {}) => ctx.request.post(baseUrl + url, { data, headers: { "Content-Type": "application/json", ...headers } });

  /* a. Danh mục và lối vào trên trang chủ: chỉ liệt kê công cụ đã mở, liên kết không chết */
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await skipIntro(ctx);
    const page = await ctx.newPage();
    for (const lang of ["vi", "en"]) {
      await page.goto(baseUrl + HUB[lang], { waitUntil: "networkidle" });
      const hub = await page.locator(".d3-tools-item:visible a.d2-btn").evaluateAll((links) => links.map((a) => a.getAttribute("href")));
      const dead = [];
      for (const href of hub) if ((await ctx.request.get(baseUrl + href, { maxRedirects: 0 })).status() !== 200) dead.push(href);
      check(`[công cụ ${lang}] danh mục liệt kê ${expected} công cụ đã mở, nút nào cũng mở được`, hub.length === expected && dead.length === 0, JSON.stringify({ hub, dead }));

      await page.goto(baseUrl + HOME[lang], { waitUntil: "networkidle" });
      const home = await page.evaluate(() => {
        const shown = (sel) => [...document.querySelectorAll(sel)].filter((el) => el.getClientRects().length > 0);
        return { entries: shown("a.d3-entry").map((a) => a.getAttribute("href")), all: shown(".d3-entries-all a").map((a) => a.getAttribute("href")) };
      });
      const marketing = planLive ? PLAN[lang] : COST[lang];
      check(`[công cụ ${lang}] trang chủ có ${expectedHome} lối vào công cụ (lối Marketing dẫn tới ${marketing}) và liên kết tới danh mục`, home.entries.length === expectedHome && home.entries.includes(marketing) && home.all[0] === HUB[lang], JSON.stringify(home));
    }
    await ctx.close();
  }

  /* b. Kiểm tra công nghệ: thiếu câu trả lời, kết quả đúng ví dụ tính tay, khôi phục sau khi tải lại, in, đặt lịch, làm lại */
  for (const [name, options, lang] of [
    ["desktop", { viewport: { width: 1440, height: 900 } }, "vi"],
    ["mobile", { ...devices["iPhone 13"] }, "en"],
  ]) {
    const tag = `[công nghệ ${name} ${lang}]`;
    const t = TEXT[lang];
    const ctx = await browser.newContext(options);
    await skipIntro(ctx);
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    // Lỗi 502 là trả lời mẫu mà bài này cố ý dựng cho form đặt lịch (xem page.route bên dưới), không phải lỗi của trang
    page.on("console", (m) => m.type() === "error" && !/status of 502/.test(m.text()) && errors.push(m.text()));
    await page.goto(baseUrl + TECH[lang], { waitUntil: "networkidle" });
    const form = page.locator("form.d3-tool-form:visible");
    const questions = form.locator(".d3-tool-part").nth(2).locator("fieldset");
    const submit = form.locator('button[type="submit"]');

    await submit.click();
    const alert = (await form.locator('[role="alert"]').textContent().catch(() => "")) ?? "";
    check(`${tag} gửi khi chưa trả lời: báo còn 9 câu, không ra kết quả`, /9/.test(alert) && (await page.locator(".d3-tool-result:visible").count()) === 0, alert);

    // Ít dữ liệu: câu nào có "Chưa biết" thì chọn "Chưa biết" → không chấm điểm tổng, không bịa số giờ
    const count = await questions.count();
    for (let i = 0; i < count; i += 1) await questions.nth(i).locator("label.d3-tool-choice").last().click();
    await submit.click();
    await page.locator(".d3-tool-result:visible").waitFor();
    const thin = await page.locator(".d3-tool-result:visible").innerText();
    check(`${tag} thiếu dữ liệu: không có điểm tổng, không có số giờ, nói rõ là chưa đủ dữ liệu`, (await page.locator(".d3-tool-score:visible").count()) === 0 && thin.toLowerCase().includes(t.noScore.toLowerCase()) && thin.includes(t.noTasks), thin.slice(0, 200));

    // Đủ dữ liệu: ví dụ của đề xuất (80 lần × 15 phút, tự động 60%, kiểm tra 2 giờ, 75.000 mỗi giờ) và mọi câu ở mức cao nhất
    await page.locator('.d3-tool-result:visible [data-tool-action="edit"]').click(); // Sửa câu trả lời
    await form.waitFor();
    for (let i = 0; i < count; i += 1) await questions.nth(i).locator("label.d3-tool-choice").nth(2).click();
    await form.locator('input[id$="-task-0-name"]').fill("Báo cáo bán hàng");
    await form.locator('input[id$="-task-0-minutes"]').fill("15");
    await form.locator('input[id$="-task-0-times"]').fill("80");
    await form.locator('input[id$="-task-0-ratio"]').fill("60");
    await form.locator('input[id$="-review"]').fill("2");
    await form.locator('input[id$="-cost"]').fill("75000");
    await submit.click();
    await page.locator(".d3-tool-result:visible").waitFor();
    const figures = await page.locator(".d3-tool-score:visible strong").allTextContents();
    const full = await page.locator(".d3-tool-result:visible").innerText();
    check(`${tag} đủ dữ liệu: tiết kiệm 10 giờ, điểm 100, giá trị ${t.money}`, figures.join(",") === "10,100" && full.includes(t.money), JSON.stringify({ figures }));
    check(`${tag} trang kết quả không tràn ngang`, (await overflow(page)) <= 0);

    await page.reload({ waitUntil: "networkidle" });
    const restored = await page.locator(".d3-tool-score:visible strong").allTextContents();
    check(`${tag} tải lại trang: kết quả còn nguyên trong phiên`, restored.join(",") === "10,100", JSON.stringify(restored));

    await page.emulateMedia({ media: "print" });
    const print = await page.evaluate(() => {
      const shown = (sel) => [...document.querySelectorAll(sel)].filter((el) => el.getClientRects().length > 0).length;
      return { header: shown(".d2-top"), footer: shown(".d2-footer"), actions: shown(".d3-tool-actions"), result: shown(".d3-tool-result") };
    });
    await page.emulateMedia({ media: "screen" });
    check(`${tag} bản in: chỉ còn kết quả, không có header, footer và nút`, print.header === 0 && print.footer === 0 && print.actions === 0 && print.result === 1, JSON.stringify(print));

    // Đặt lịch: không bao giờ báo thành công giả
    await page.locator('.d3-tool-result:visible [data-tool-action="book"]').click();
    const book = page.locator("form.d3-tool-book:visible");
    await book.waitFor();
    const send = book.locator('button[type="submit"]');
    if (await send.isDisabled()) {
      check(`${tag} đặt lịch: kênh nhận chưa cấu hình → nút khoá, có ghi chú "chờ kết nối"`, (await book.locator('[role="note"]').count()) === 1);
    } else {
      let calls = 0;
      await page.route("**/api/contact", async (route) => {
        calls += 1;
        const body = route.request().postDataJSON();
        const valid = body.kind === "tool" && body.tool === "tech" && body.tech?.answers?.q06 === 2 && body.tech?.tasks?.[0]?.minutes === 15 && !("cost" in (body.tech ?? {}));
        if (calls === 1) return route.fulfill({ status: 502, contentType: "application/json", body: JSON.stringify({ ok: false, code: "DELIVERY_FAILED" }) });
        return route.fulfill({ status: valid ? 200 : 400, contentType: "application/json", body: JSON.stringify(valid ? { ok: true } : { ok: false, code: "BAD_REQUEST" }) });
      });
      await book.locator('input[name="name"]').fill("Nguyễn Văn Thử");
      await book.locator('input[name="contact"]').fill("thu@example.com");
      await send.click();
      await book.locator('[role="alert"]').waitFor();
      check(`${tag} đặt lịch: máy chủ báo lỗi → hiện lỗi, giữ nguyên thông tin đã nhập, không báo đã nhận`, (await book.locator('input[name="name"]').inputValue()) === "Nguyễn Văn Thử" && (await page.locator(".d3-tool-done:visible").count()) === 0);
      await send.click();
      await page.locator(".d3-tool-done:visible").waitFor();
      check(`${tag} đặt lịch: máy chủ nhận → báo "đã nhận yêu cầu" (không nói đã đặt lịch), gửi kèm câu trả lời và không gửi chi phí`, ((await page.locator(".d3-tool-done:visible").innerText()) ?? "").includes(t.done) && calls === 2);
      await page.unroute("**/api/contact");
    }

    await page.locator('.d3-tool-result:visible [data-tool-action="restart"]').click(); // Làm lại từ đầu
    await form.waitFor();
    const cleared = await form.evaluate((el) => ({ checked: el.querySelectorAll("input:checked").length, minutes: el.querySelector('input[id$="-task-0-minutes"]')?.value }));
    check(`${tag} làm lại từ đầu: bảng hỏi trống`, cleared.checked === 0 && cleared.minutes === "", JSON.stringify(cleared));
    check(`${tag} không lỗi console`, errors.length === 0, errors.slice(0, 3).join(" | "));
    await ctx.close();
  }

  /* c. Cổng nhận yêu cầu đặt lịch (không gửi lead thật: dữ liệu sai bị từ chối trước khi tới bước gửi) */
  {
    const ctx = await browser.newContext();
    const bad = await post(ctx, "/api/contact", { kind: "tool", tool: "tech", lang: "vi", name: "", contact: "abc", website: "", elapsedMs: 5000 });
    const body = await bad.json().catch(() => ({}));
    check("[cổng lead] yêu cầu đặt lịch thiếu họ tên và sai liên hệ: 422 kèm lỗi từng trường", bad.status() === 422 && body.code === "VALIDATION" && Boolean(body.errors?.name) && Boolean(body.errors?.contact), JSON.stringify(body));
    const fast = await post(ctx, "/api/contact", { kind: "tool", tool: "tech", name: "Nguyễn Văn Thử", contact: "thu@example.com", website: "", elapsedMs: 200 });
    check("[cổng lead] gửi quá nhanh (dưới 3 giây): bị coi là spam", fast.status() === 400 && (await fast.json().catch(() => ({}))).code === "SPAM");
    await ctx.close();
  }

  /* d. Kiểm tra website */
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await skipIntro(ctx);
    const other = await post(ctx, "/api/tools/check", { tool: "khac", url: "example.com" });
    const cross = await post(ctx, "/api/tools/check", { tool: "seo", url: "example.com" }, { Origin: "https://trang-la.example" });
    check("[cổng công cụ] công cụ lạ → 400, gọi từ website khác → 403", other.status() === 400 && cross.status() === 403, `${other.status()} ${cross.status()}`);

    if (!seoLive) {
      const off = await post(ctx, "/api/tools/check", { tool: "seo", url: "example.com" });
      check("[kiểm tra website] chưa có cổng công cụ SEO: trang ẩn (404) và cổng trả NOT_CONFIGURED, không dựng kết quả thay", off.status() === 503 && (await off.json().catch(() => ({}))).code === "NOT_CONFIGURED");
      await ctx.close();
      return { seoSample: null };
    }

    const invalid = await post(ctx, "/api/tools/check", { tool: "seo", url: "http://127.0.0.1/admin" });
    check("[cổng công cụ] địa chỉ nội bộ bị từ chối trước khi gọi công cụ", invalid.status() === 422 && (await invalid.json().catch(() => ({}))).code === "INVALID_URL");

    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    // Giữ lại một trả lời thật của cổng kiểm tra (bản tóm tắt kèm chữ ký) cho bài kiểm trang báo cáo, để không tốn thêm lượt gọi
    page.on("response", async (response) => {
      if (!response.url().endsWith("/api/tools/check") || response.status() !== 200) return;
      const body = await response.json().catch(() => null);
      if (!seoSample && body?.summary?.score === 94 && body.summary.scoredBy === "tool") seoSample = body;
    });
    // Cổng giới hạn 6 lượt mỗi 10 phút theo IP và 12 lượt mỗi giờ theo tên miền đích. Bài này chạy 6 lượt cho tiếng Việt,
    // nên mỗi ngôn ngữ dùng một IP thử riêng (máy chủ chạy trên máy đọc x-forwarded-for; trên Vercel, nền tảng tự đặt header này)
    // và tên miền mẫu mang mã lượt chạy (máy giả lập chỉ đọc nhãn đầu: mau / sach / ...), để chạy lại nhiều lần không vướng trần.
    const runId = Date.now().toString(36);
    const ipBase = (Date.now() >> 10) % 200;
    for (const [langIndex, lang] of ["vi", "en"].entries()) {
      const tag = `[kiểm tra website ${lang}]`;
      const t = TEXT[lang];
      await page.setExtraHTTPHeaders({ "x-forwarded-for": `198.51.100.${ipBase + langIndex + 1}` });
      await page.goto(baseUrl + SEO[lang], { waitUntil: "networkidle" });
      const run = page.locator("form.d3-tool-run:visible");
      const result = page.locator(".d3-tool-result:visible");
      const go = async (url) => {
        await run.locator('input[name="url"]').fill(url.replace(".example.test", `.r${runId}.example.test`));
        await run.locator('button[type="submit"]').click();
      };

      await go("localhost");
      await run.locator('[role="alert"]').waitFor();
      check(`${tag} địa chỉ sai: báo lỗi ngay, không ra kết quả`, (await result.count()) === 0);

      await go("mau.example.test/san-pham");
      await result.waitFor();
      const score = await result.locator(".d3-seo-ring-label strong").allTextContents();
      const top = await result.locator(".d3-tool-finding").count();
      const failing = await result.locator('.d3-seo-check[data-status="fail"]').count();
      const groups = await result.locator("[data-seo-group]").count();
      check(`${tag} trang có lỗi: điểm 94 do công cụ chấm (tính tay), bảy nhóm, ba việc nên làm trước, sáu dòng chưa đạt trong bảng chi tiết`, score.join(",") === "94" && groups === 7 && top === 3 && failing === 6, JSON.stringify({ score, groups, top, failing }));
      const speed = result.locator("[data-seo-speed]");
      check(`${tag} tốc độ: hai cột di động / máy tính, có điểm hiệu năng và LCP`, (await speed.locator(".d3-seo-speed-col").count()) === 2 && (await speed.locator(".d3-seo-perf strong").allTextContents()).join(",") === "62,91");
      await result.locator('.d3-seo-check[data-status="fail"] summary').first().click();
      check(`${tag} dòng chưa đạt mở ra có vì sao và cách xử lý`, (await result.locator('.d3-seo-check[data-status="fail"] details[open] .d3-tool-finding-body').count()) === 1);
      const deepItems = await result.locator("[data-seo-deep-item]").count();
      const deepText = (await result.locator("[data-seo-deep]").innerText()).replaceAll("GA4", ""); // tên sản phẩm của Google, không phải số liệu
      check(`${tag} phân tích chuyên sâu: bốn mục khoá, không có con số`, deepItems === 4 && !/\d/.test(deepText), deepText.match(/.{0,30}\d.{0,30}/)?.[0] ?? "");
      await result.locator('[data-seo-deep-action="authority"]').click();
      const deepForm = result.locator("[data-seo-deep] form.d3-tool-book");
      await deepForm.waitFor();
      check(`${tag} chọn một mục chuyên sâu: form yêu cầu lịch mở ngay dưới, tiêu đề nêu mục đã chọn`, (await deepForm.count()) === 1 && (await deepForm.innerText()).length > 0);
      check(`${tag} trang kết quả không tràn ngang`, (await overflow(page)) <= 0);

      if (lang === "vi") {
        await go("sach.example.test");
        await result.locator(".d3-seo-ring-label strong", { hasText: "100" }).waitFor();
        check(`${tag} trang đạt hết: 100 điểm, nói là đạt, không gợi lỗi, mọi dòng chi tiết là đạt`, (await result.locator(".d3-tool-finding").count()) === 0 && (await result.innerText()).includes(t.clean) && (await result.locator('.d3-seo-check:not([data-status="pass"])').count()) === 0);

        await go("v1.example.test/san-pham");
        await result.locator(".d3-seo-ring-label strong", { hasText: "94" }).waitFor();
        // Tính tay: lập chỉ mục 92, on-page 81,8 (bản 1 không có tỷ lệ mức độ), ba nhóm còn lại 100; Uy tín và Đo lường chưa có phép kiểm → độ phủ 80%
        check(`${tag} công cụ còn trả theo bản 1: website tự chấm bằng cùng công thức (94, độ phủ 80%), không có khối tốc độ`, (await result.locator("[data-seo-speed]").count()) === 0 && (await result.locator('.d3-seo-check[data-status="fail"]').count()) === 5);

        await go("khong-doc.example.test");
        await result.getByText(t.unreadable).waitFor();
        check(`${tag} trang không đọc được: nêu nguyên nhân, không chấm điểm`, (await result.locator(".d3-seo-ring").count()) === 0);

        await go("js.example.test");
        await result.getByText(t.partial).waitFor();
        check(`${tag} trang dựng bằng JavaScript: báo kết quả một phần, đánh dấu các phép kiểm chưa đo`, (await result.locator('.d3-seo-check[data-status="unmeasured"]').count()) >= 10 && (await result.locator(".d3-tool-finding").count()) === 0);

        await go("loi.example.test");
        await run.locator('[role="alert"]').waitFor();
        check(`${tag} công cụ lỗi: báo thử lại sau, không dựng kết quả thay`, (await result.count()) === 0);
      }
    }
    check("[kiểm tra website] không lỗi trang", errors.length === 0, errors.slice(0, 3).join(" | "));
    await ctx.close();
  }
  return { seoSample };
}

// Chạy riêng
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const baseUrl = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
  const results = [];
  const check = (name, ok, detail = "") => {
    results.push({ name, ok });
    console.log(`${ok ? "✓" : "✗"} ${name}${detail ? ` — ${detail}` : ""}`);
  };
  const seoLive = (await fetch(baseUrl + SEO.vi, { redirect: "manual" })).status === 200;
  const planLive = (await fetch(baseUrl + PLAN.vi, { redirect: "manual" })).status === 200;
  const browser = await chromium.launch();
  const { seoSample } = await runToolsQa({ browser, baseUrl, check, seoLive, planLive });
  const { runMoreToolsQa } = await import("./qa-tools-more.mjs");
  await runMoreToolsQa({ browser, baseUrl, check, planLive, seoSample });
  await browser.close();
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} kiểm tra đạt`);
  process.exit(failed.length ? 1 : 0);
}
