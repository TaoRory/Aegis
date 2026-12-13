// Kiểm tra website chính (bản 2.0, lên gốc 2026-12-08: tiếng Việt ở /, tiếng Anh ở /en) trên bản build production.
// Chạy: pnpm build && pnpm start --port 3311 (cửa sổ khác) rồi node scripts/qa-demo3.mjs http://localhost:3311
// Next giữ trang cũ ở trạng thái ẩn trong DOM khi đổi trang: mọi bộ chọn chỉ lấy phần tử ĐANG HIỆN.
import { chromium, devices } from "playwright";

const baseUrl = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
const results = [];
const check = (name, ok, detail = "") => {
  results.push({ name, ok });
  console.log(`${ok ? "✓" : "✗"} ${name}${detail ? ` — ${detail}` : ""}`);
};

const browser = await chromium.launch();
const viewports = [
  { name: "desktop", options: { viewport: { width: 1440, height: 900 } } },
  { name: "laptop", options: { viewport: { width: 1280, height: 720 } } },
  { name: "tablet", options: { viewport: { width: 768, height: 1024 } } },
  { name: "mobile", options: { ...devices["iPhone 13"] } },
];

// Bảng trang đang sống (khớp SITE_ROUTES + SITE_LIVE trong src/content/main)
const SITE = {
  vi: { home: "/", webapp: "/web-app", marketing: "/marketing-thue-ngoai", about: "/ve-aegis", contact: "/lien-he", privacy: "/chinh-sach-bao-mat", tools: "/cong-cu", toolTech: "/cong-cu/kiem-tra-cong-nghe", toolCost: "/cong-cu/chi-phi-doi-marketing" },
  en: { home: "/en", webapp: "/en/web-app", marketing: "/en/marketing-outsourcing", about: "/en/about", contact: "/en/contact", privacy: "/en/privacy", tools: "/en/free-tools", toolTech: "/en/free-tools/technology-check", toolCost: "/en/free-tools/team-cost" },
};
// "Kiểm tra website" chỉ mở khi bản build có SEO_TOOL_URL + SEO_TOOL_TOKEN (SITE_LIVE trong shell.ts): dò trạng thái thật của bản đang chạy
const SEO_PAGES = { vi: "/cong-cu/kiem-tra-website", en: "/en/free-tools/seo-audit" };
const seoLive = (await fetch(baseUrl + SEO_PAGES.vi, { redirect: "manual" })).status === 200;
if (seoLive) for (const lang of ["vi", "en"]) SITE[lang].toolSeo = SEO_PAGES[lang];
console.log(`Công cụ "Kiểm tra website": ${seoLive ? "đang mở" : "đang ẩn (bản build không có SEO_TOOL_URL / SEO_TOOL_TOKEN)"}`);
// "Kế hoạch Marketing" chỉ mở khi bản build có khoá AI (OPENAI_API_KEY hoặc AI_GATEWAY_API_KEY) + kho đếm chung Upstash
const PLAN_PAGES = { vi: "/cong-cu/ke-hoach-marketing", en: "/en/free-tools/marketing-growth" };
const planLive = (await fetch(baseUrl + PLAN_PAGES.vi, { redirect: "manual" })).status === 200;
if (planLive) for (const lang of ["vi", "en"]) SITE[lang].toolPlan = PLAN_PAGES[lang];
console.log(`Công cụ "Kế hoạch Marketing": ${planLive ? "đang mở" : "đang ẩn (bản build không có khoá AI / Upstash)"}`);
// /bao-cao và /en/report không có trang danh sách: chỉ có trang riêng /bao-cao/<mã>
const HIDDEN = ["/dao-tao-ai", "/en/ai-training", "/tu-dong-hoa", "/en/automation", "/seminar", "/cong-cu/n8n", "/bao-cao", "/en/report", ...(seoLive ? [] : Object.values(SEO_PAGES)), ...(planLive ? [] : Object.values(PLAN_PAGES))];
const H1 = { vi: /Kiến tạo tài sản số\.\s*Xây dựng giá trị bền vững\./, en: /Building digital assets\.\s*Creating lasting value\./ };
const CTA = { vi: "Nhận tư vấn", en: "Talk to us" };

const shownJs = `(sel) => [...document.querySelectorAll(sel)].filter((el) => el.getClientRects().length > 0)`;
const skipIntro = (ctx) => ctx.addInitScript(() => sessionStorage.setItem("aegis-d3-intro", "1"));
const watchErrors = (page, list) => {
  page.on("pageerror", (e) => list.push(String(e)));
  page.on("console", (m) => m.type() === "error" && list.push(m.text()));
};

/** Thông tin chung của trang đang mở (mọi trang đều phải đạt) */
const pageFacts = (page) =>
  page.evaluate((shownSrc) => {
    const shown = eval(shownSrc);
    const main = shown("main")[0];
    const alt = Object.fromEntries([...document.querySelectorAll('link[rel="alternate"][hreflang]')].map((l) => [l.hreflang, l.getAttribute("href")]));
    return {
      lang: document.documentElement.lang,
      h1: shown("h1").length,
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      robots: document.querySelector('meta[name="robots"]')?.content ?? "",
      canonical: document.querySelector('link[rel="canonical"]')?.getAttribute("href") ?? "",
      alt,
      text: main?.innerText ?? "",
      marks: shown(".d2-mark, .d3-fill-w").length,
      chrome: shown(".d2-top a[href], .d2-footer a[href], #d2-menu a[href]").map((a) => a.getAttribute("href")),
    };
  }, shownJs);
const path = (href) => (href ? new URL(href, baseUrl).pathname.replace(/(.)\/$/, "$1") : "");

/* 1. Mọi trang × 4 khổ màn hình × 2 ngôn ngữ: 200, html[lang], một h1, không tràn ngang, được lập chỉ mục, canonical + hreflang, không giá */
const chromeLinks = new Set();
for (const vp of viewports) {
  const ctx = await browser.newContext(vp.options);
  await skipIntro(ctx);
  const page = await ctx.newPage();
  const errors = [];
  watchErrors(page, errors);
  for (const lang of ["vi", "en"]) {
    for (const [key, url] of Object.entries(SITE[lang])) {
      const tag = `[${vp.name} ${lang} ${key}]`;
      const res = await page.goto(baseUrl + url, { waitUntil: "networkidle" });
      await page.waitForTimeout(300);
      const f = await pageFacts(page);
      f.chrome.forEach((href) => chromeLinks.add(href));
      const other = lang === "vi" ? "en" : "vi";
      const pair = SITE[other][key];
      check(
        `${tag} 200, html[lang]=${lang}, một h1, không tràn ngang`,
        res?.status() === 200 && f.lang === lang && f.h1 === 1 && f.overflow <= 0,
        JSON.stringify({ status: res?.status(), lang: f.lang, h1: f.h1, overflow: f.overflow }),
      );
      check(
        `${tag} được lập chỉ mục, canonical về chính nó, hreflang vi/en/x-default đúng cặp`,
        !/noindex/.test(f.robots) && path(f.canonical) === url && path(f.alt[lang]) === url && path(f.alt[other]) === pair && path(f.alt["x-default"]) === SITE.vi[key],
        JSON.stringify({ robots: f.robots, canonical: f.canonical, alt: f.alt }),
      );
      const price = f.text.match(/[0-9][0-9.,]*\s*(triệu|tr\/|VND|VNĐ|₫|đ\/|đồng|USD|\$)/i);
      const oldPlan = f.text.match(/\b(Own|Grow|Amplify)\b/);
      check(`${tag} không hiện giá, không tên gói cũ, không chữ tô khối màu`, !price && !oldPlan && f.marks === 0, JSON.stringify({ price: price?.[0], oldPlan: oldPlan?.[0], marks: f.marks }));
    }
  }
  check(`[${vp.name}] không lỗi console`, errors.length === 0, errors.slice(0, 3).join(" | "));
  await ctx.close();
}

/* 2. Header, footer và menu điện thoại không có liên kết chết (trả thẳng 200, không qua chuyển hướng) */
{
  const ctx = await browser.newContext();
  const bad = [];
  for (const href of chromeLinks) {
    if (!href.startsWith("/")) continue;
    const res = await ctx.request.get(baseUrl + href.split("#")[0], { maxRedirects: 0 });
    if (res.status() !== 200) bad.push(`${href} → ${res.status()}`);
  }
  check(`[khung] ${chromeLinks.size} liên kết ở header/footer/menu đều trả 200`, bad.length === 0, bad.join(" | "));
  await ctx.close();
}

/* 3. Nội dung từng trang (máy tính và điện thoại) */
for (const vp of [viewports[0], viewports[3]]) {
  const ctx = await browser.newContext(vp.options);
  await skipIntro(ctx);
  const p = await ctx.newPage();
  for (const lang of ["vi", "en"]) {
    const s = SITE[lang];
    const tag = `[${vp.name} ${lang}]`;

    // Trang chủ: màn đầu, tường logo, hai ô sản phẩm, lời mời cuối
    await p.goto(baseUrl + s.home, { waitUntil: "networkidle" });
    await p.waitForTimeout(600);
    const home = await p.evaluate(
      ([shownSrc, cta]) => {
        const shown = eval(shownSrc);
        const h1 = shown("h1")[0];
        const btn = shown("main a").find((a) => a.textContent.includes(cta));
        const r = btn?.getBoundingClientRect();
        const logos = shown(".d3-partner-logo");
        return {
          h1: h1?.textContent ?? "",
          opacity: h1 ? getComputedStyle(h1).opacity : "0",
          ctaInView: !!r && r.top >= 0 && r.bottom <= window.innerHeight,
          cells: shown(".d3-partners > li").length,
          logos: logos.length,
          loaded: logos.filter((img) => img.naturalWidth > 0).length,
          named: logos.every((img) => img.alt.trim().length > 0),
          wallLinks: shown(".d3-partners a").length,
          words: shown(".d3-partner-word").length,
          tiles: shown(".d3-duo-item").map((a) => a.getAttribute("href")),
          final: shown(".d3-final a").map((a) => a.getAttribute("href")),
        };
      },
      [shownJs, CTA[lang]],
    );
    check(`${tag} trang chủ: tiêu đề đúng hướng mới, hiện ngay, nút "${CTA[lang]}" trong màn đầu`, H1[lang].test(home.h1) && home.opacity === "1" && home.ctaInView, home.h1.slice(0, 70));
    check(
      `${tag} tường logo: 7 logo tải được, có alt, không tên bằng chữ, chỉ ô mời có liên kết`,
      home.cells === 8 && home.logos === 7 && home.loaded === 7 && home.named && home.words === 0 && home.wallLinks === 1,
      JSON.stringify({ cells: home.cells, logos: home.logos, loaded: home.loaded, links: home.wallLinks }),
    );
    check(
      `${tag} hai ô sản phẩm dẫn tới web app và marketing; lời mời cuối dẫn tới form`,
      home.tiles.length === 2 && home.tiles[0] === s.webapp && home.tiles[1] === s.marketing && home.final.some((h) => h.startsWith(s.contact)),
      JSON.stringify(home.tiles.concat(home.final)),
    );

    // Hai trang sản phẩm
    for (const [key, preset, next] of [
      ["webapp", "web", "marketing"],
      ["marketing", "marketing", "webapp"],
    ]) {
      await p.goto(baseUrl + s[key], { waitUntil: "networkidle" });
      await p.waitForTimeout(400);
      const pg = await p.evaluate((shownSrc) => {
        const shown = eval(shownSrc);
        return {
          scope: shown(".d3-scope > div").length,
          touch: shown(".d3-touch-group li").length,
          familiar: shown(".d3-familiar > li").length,
          steps: shown(".d3-timeline > li").length,
          logos: shown(".d3-partner-row > li").length,
          links: shown("main a[href]").map((a) => a.getAttribute("href")),
        };
      }, shownJs);
      const story = key === "webapp" ? pg.touch >= 6 && pg.familiar === 0 : pg.familiar >= 3 && pg.touch === 0;
      check(
        `${tag} trang ${key}: hàng logo, đầu việc, ${key === "webapp" ? "điểm chạm" : "bạn có thấy quen không"}, các bước; nút tư vấn mang ?dv=${preset}; lối sang sản phẩm còn lại`,
        pg.logos === 7 && pg.scope >= 3 && story && pg.steps >= 3 && pg.links.includes(`${s.contact}?dv=${preset}`) && pg.links.includes(s[next]),
        JSON.stringify({ logos: pg.logos, scope: pg.scope, touch: pg.touch, familiar: pg.familiar, steps: pg.steps }),
      );
    }

    // Về Aegis: hàng logo + ban giám đốc (3 người, đủ 3 ảnh, CTO mang học vị)
    await p.goto(baseUrl + s.about, { waitUntil: "networkidle" });
    await p.locator(".d3-team:visible").scrollIntoViewIfNeeded();
    await p.waitForTimeout(900);
    const team = await p.evaluate((shownSrc) => {
      const shown = eval(shownSrc);
      return {
        logos: shown(".d3-partner-row > li").length,
        cards: shown(".d3-member").length,
        loaded: shown(".d3-member img").filter((img) => img.complete && img.naturalWidth > 0).length,
        empty: shown('.d3-member-photo[data-empty="true"]').length,
        names: shown(".d3-member h3").map((h) => h.textContent),
      };
    }, shownJs);
    check(
      `${tag} về Aegis: hàng logo, 3 thẻ lãnh đạo đủ ảnh, không còn Bá Cường, Diệu Chi mang học vị`,
      team.logos === 7 &&
        team.cards === 3 &&
        team.loaded === 3 &&
        team.empty === 0 &&
        !team.names.some((n) => /Cường/.test(n)) &&
        team.names.some((n) => (lang === "vi" ? /^ThS\. .*Diệu Chi/ : /Diệu Chi, MSc/).test(n)),
      JSON.stringify(team),
    );

    // Liên hệ: có form; ?dv=web vẫn trả 200
    const c = await p.goto(`${baseUrl}${s.contact}?dv=web`, { waitUntil: "networkidle" });
    check(`${tag} liên hệ trả 200 và có form`, c?.status() === 200 && (await p.locator("form:visible").count()) >= 1);
  }
  await ctx.close();
}

/* 4. Trang chưa mở thì 404; trang 404 cùng giao diện, noindex, có lối về hai trang chủ */
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const statuses = [];
  for (const url of HIDDEN) statuses.push([url, (await ctx.request.get(baseUrl + url, { maxRedirects: 0 })).status()]);
  check("[ẩn] Đào tạo AI, Tự động hoá, Seminar và các công cụ chưa mở: trả 404", statuses.every(([, s]) => s === 404), JSON.stringify(statuses));
  const p = await ctx.newPage();
  const res = await p.goto(`${baseUrl}/khong-co-trang-nay`, { waitUntil: "networkidle" });
  const nf = await p.evaluate((shownSrc) => {
    const shown = eval(shownSrc);
    return {
      h1: shown("h1").length,
      robots: document.querySelector('meta[name="robots"]')?.content ?? "",
      links: shown("[data-d2-404] a[href]").map((a) => a.getAttribute("href")),
      header: shown(".d2-top").length,
    };
  }, shownJs);
  check("[404] trả 404, một h1, noindex, có header, nút về / và /en", res?.status() === 404 && nf.h1 === 1 && /noindex/.test(nf.robots) && nf.header === 1 && nf.links.includes("/") && nf.links.includes("/en"), JSON.stringify(nf));
  await ctx.close();
}

/* 5. Địa chỉ cũ chuyển 308 MỘT lần tới trang đang sống; khu cũ vẫn mở; ngôn ngữ thẻ html; sitemap */
{
  const ctx = await browser.newContext();
  const moved = [
    ["/demo4", "/"],
    ["/demo4/web-app", "/web-app"],
    ["/demo4/en", "/en"],
    ["/demo4/en/about", "/en/about"],
    ["/demo3", "/en"],
    ["/demo3/vi/work", "/"],
    ["/vi", "/"],
    ["/vi/contact", "/lien-he"],
    ["/vi/about", "/ve-aegis"],
    ["/vi/work/vidi26", "/ve-aegis"],
    ["/vi/services/web", "/web-app"],
    ["/vi/services/social", "/marketing-thue-ngoai"],
    ["/vi/plans", "/marketing-thue-ngoai"],
    ["/vi/blog", "/"],
    ["/contact", "/en/contact"],
    ["/about", "/en/about"],
    ["/work/vidi26", "/en/about"],
    ["/services/web", "/en/web-app"],
    ["/services/growth", "/en/marketing-outsourcing"],
    ["/services/ai", "/en"],
    ["/plans", "/en/marketing-outsourcing"],
    ["/blog", "/en"],
    ["/web", "/web-app"],
    ["/marketing", "/marketing-thue-ngoai"],
    ["/en/web", "/en/web-app"],
    ["/mau-giao-dien", "/"],
    ["/free-tools", "/cong-cu"],
    ["/free-tools/technology-check", "/cong-cu/kiem-tra-cong-nghe"],
    ["/free-tools/team-cost", "/cong-cu/chi-phi-doi-marketing"],
    ...(planLive ? [["/free-tools/marketing-growth", "/cong-cu/ke-hoach-marketing"]] : []),
    ...(seoLive ? [["/free-tools/seo-audit", "/cong-cu/kiem-tra-website"]] : []),
  ];
  const wrong = [];
  for (const [from, to] of moved) {
    const res = await ctx.request.get(baseUrl + from, { maxRedirects: 0 });
    const location = res.headers()["location"] ?? "";
    const target = location ? (await ctx.request.get(new URL(location, baseUrl).href, { maxRedirects: 0 })).status() : 0;
    if (res.status() !== 308 || path(location) !== to || target !== 200) wrong.push(`${from} → ${res.status()} ${location} (${target})`);
  }
  check(`[chuyển hướng] ${moved.length} địa chỉ cũ chuyển 308 một lần tới trang trả 200`, wrong.length === 0, wrong.join(" | "));

  const keep = [];
  for (const url of ["/demo1", "/demo2", "/demo2/vi", "/mau-giao-dien/atelier", "/factory", "/en/factory"]) {
    const res = await ctx.request.get(baseUrl + url);
    if (res.status() !== 200) keep.push(`${url} → ${res.status()}`);
  }
  check("[khu cũ] /demo1, /demo2, mẫu giao diện, Factory vẫn mở được", keep.length === 0, keep.join(" | "));

  const p = await ctx.newPage();
  const langs = [];
  for (const [url, want] of [
    ["/", "vi"],
    ["/en", "en"],
    ["/demo2", "en"],
    ["/demo2/vi", "vi"],
  ]) {
    await p.goto(baseUrl + url, { waitUntil: "domcontentloaded" });
    const got = await p.evaluate(() => document.documentElement.lang);
    if (got !== want) langs.push(`${url}: ${got}`);
  }
  check("[ngôn ngữ] html[lang]: / = vi, /en = en, /demo2 = en, /demo2/vi = vi", langs.length === 0, langs.join(" | "));

  // Sitemap chỉ có nội dung khi biết tên miền (NEXT_PUBLIC_SITE_URL / Vercel); nếu có thì đúng các trang đang sống
  const xml = await (await ctx.request.get(`${baseUrl}/sitemap.xml`)).text();
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => path(m[1]));
  const live = Object.values(SITE).flatMap((s) => Object.values(s));
  check(
    `[sitemap] ${locs.length ? `${locs.length} địa chỉ, đúng các trang đang sống` : "trống (chưa biết tên miền)"}`,
    locs.length === 0 || (locs.length === live.length && locs.every((l) => live.includes(l))),
    locs.join(" "),
  );
  await ctx.close();
}

/* 6. Header, chuyển trang, đổi ngôn ngữ, menu điện thoại */
{
  const errors = [];
  const pillState = (page) =>
    page.evaluate(() => {
      const shown = (list) => [...list].find((el) => el.getClientRects().length > 0) ?? null;
      const pill = shown(document.querySelectorAll(".d3-nav-pill"));
      const lit = shown(document.querySelectorAll('.d2-nav a[data-lit="true"]'));
      return { on: pill?.getAttribute("data-on") ?? null, left: pill ? getComputedStyle(pill).getPropertyValue("--pl") : null, lit: lit?.getAttribute("data-path") ?? null };
    });

  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await skipIntro(ctx);
  await ctx.addInitScript(() => {
    window.__vt = [];
    const start = document.startViewTransition?.bind(document);
    if (start)
      document.startViewTransition = (arg) => {
        const t = start(arg);
        t.ready.then(
          () => window.__vt.push(document.getAnimations().map((a) => a.animationName).join(",")),
          () => window.__vt.push("skipped"),
        );
        return t;
      };
  });
  const page = await ctx.newPage();
  watchErrors(page, errors);
  await page.goto(`${baseUrl}/marketing-thue-ngoai`, { waitUntil: "networkidle" });
  await page.waitForTimeout(800);
  const rest = await pillState(page);
  check("[header] viên chỉ mục nằm dưới trang đang xem", rest.on === "true" && rest.lit === "marketing", JSON.stringify(rest));
  await page.hover('.d2-nav a[data-path="about"]:visible');
  await page.waitForTimeout(700);
  const hovered = await pillState(page);
  check("[header] rê chuột: viên trượt sang mục đang rê", hovered.lit === "about" && hovered.left !== rest.left, JSON.stringify(hovered));
  await page.mouse.move(700, 620);
  await page.waitForTimeout(700);
  const back = await pillState(page);
  check("[header] rời chuột: viên về lại trang đang xem", back.lit === "marketing" && back.left === rest.left, JSON.stringify(back));

  await page.click('.d2-nav a[data-path="webapp"]:visible');
  await page.waitForURL("**/web-app");
  await page.waitForTimeout(1500);
  const moved = await pillState(page);
  const head = await page.evaluate(() => {
    const el = [...document.querySelectorAll("h1")].find((node) => node.getClientRects().length > 0);
    return { visible: el ? getComputedStyle(el).visibility : null, text: el?.textContent?.slice(0, 40) };
  });
  const vt = await page.evaluate(() => window.__vt);
  check("[chuyển trang] bấm menu: sang trang mới, viên theo sang, tiêu đề hiện", moved.lit === "webapp" && head.visible === "visible", JSON.stringify({ moved, head }));
  check("[chuyển trang] view transition chạy đủ hai nửa tấm màn", vt.length === 1 && /d3-page-out/.test(vt[0]) && /d3-page-in/.test(vt[0]), JSON.stringify(vt));

  await page.goBack();
  await page.waitForURL("**/marketing-thue-ngoai");
  await page.waitForTimeout(1200);
  const restored = await pillState(page);
  check("[chuyển trang] Back: trang cũ hiện lại, viên đứng đúng mục", (await page.locator("h1:visible").count()) === 1 && restored.lit === "marketing", JSON.stringify(restored));

  await page.click(".d2-logo:visible");
  await page.waitForURL(/^https?:\/\/[^/]+\/?$/);
  await page.waitForTimeout(1200);
  const home = await pillState(page);
  check("[header] trang chủ: không có mục đang xem nên viên tắt", home.on !== "true", JSON.stringify(home));

  // Đổi ngôn ngữ: nút EN ở trang web app tiếng Việt dẫn sang đúng trang tiếng Anh
  await page.goto(`${baseUrl}/web-app`, { waitUntil: "networkidle" });
  const langLinks = await page.evaluate(() => [...document.querySelectorAll(".d2-top a[href]")].filter((a) => a.getClientRects().length > 0).map((a) => a.getAttribute("href")));
  check("[đổi ngôn ngữ] header trang web app tiếng Việt có lối sang /en/web-app", langLinks.includes("/en/web-app"), JSON.stringify(langLinks));
  check("[header] không lỗi console khi rê, bấm và đổi trang", errors.length === 0, errors.slice(0, 3).join(" | "));
  await ctx.close();

  // Điện thoại: menu phủ kín, khoá cuộn, Esc trả focus, bấm link thì đổi trang và mở khoá
  const phone = await browser.newContext({ ...devices["iPhone 13"] });
  await skipIntro(phone);
  const mobile = await phone.newPage();
  const locked = () => mobile.evaluate(() => /hidden|clip/.test(getComputedStyle(document.documentElement).overflow));
  await mobile.goto(`${baseUrl}/`, { waitUntil: "networkidle" });
  await mobile.waitForTimeout(1200);
  await mobile.locator(".d2-menu-toggle:visible").tap();
  await mobile.waitForTimeout(900);
  const menu = await mobile.evaluate(() => {
    const el = [...document.querySelectorAll("#d2-menu")].find((node) => node.getClientRects().length > 0);
    const rect = el.getBoundingClientRect();
    return { bottom: Math.round(rect.bottom), screen: window.innerHeight, overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth };
  });
  check("[menu điện thoại] phủ kín dưới header, khoá cuộn trang, không tràn ngang", menu.bottom >= menu.screen - 1 && menu.overflowX <= 0 && (await locked()), JSON.stringify(menu));
  await mobile.keyboard.press("Escape");
  await mobile.waitForTimeout(600);
  check(
    "[menu điện thoại] Esc: đóng, trả focus về nút Menu, mở khoá cuộn",
    (await mobile.locator("#d2-menu:visible").count()) === 0 && (await mobile.evaluate(() => document.activeElement?.className)) === "d2-menu-toggle" && !(await locked()),
  );
  await mobile.locator(".d2-menu-toggle:visible").tap();
  await mobile.waitForTimeout(700);
  await mobile.locator('#d2-menu a[href="/ve-aegis"]:visible').first().tap();
  await mobile.waitForURL("**/ve-aegis");
  await mobile.waitForTimeout(1200);
  check("[menu điện thoại] bấm link: sang trang mới, menu đóng, mở khoá cuộn", (await mobile.locator("#d2-menu:visible").count()) === 0 && !(await locked()));
  await phone.close();
}

/* 7. Tắt JavaScript và giảm chuyển động: chữ và nút vẫn hiện đủ, không chờ cuộn */
for (const [name, options] of [
  ["tắt JavaScript", { javaScriptEnabled: false, viewport: { width: 1440, height: 900 } }],
  ["giảm chuyển động", { reducedMotion: "reduce", viewport: { width: 1440, height: 900 } }],
  ["giảm chuyển động · điện thoại", { ...devices["iPhone 13"], reducedMotion: "reduce" }],
]) {
  const ctx = await browser.newContext(options);
  const p = await ctx.newPage();
  const bad = [];
  for (const url of [...Object.values(SITE.vi), SITE.en.home]) {
    await p.goto(baseUrl + url, { waitUntil: "load" });
    await p.waitForTimeout(400);
    const hidden = await p.evaluate(() =>
      [...document.querySelectorAll("main :is(h1,h2,h3,p,li,dt,dd,a.d2-btn)")]
        .filter((el) => el.getClientRects().length > 0 && !el.closest(".sr-only"))
        .filter((el) => {
          for (let node = el; node && node !== document.body; node = node.parentElement) if (Number(getComputedStyle(node).opacity) < 0.99) return true;
          return false;
        })
        .map((el) => el.textContent.trim().slice(0, 30)),
    );
    if (hidden.length) bad.push(`${url}: ${hidden.length} (${hidden.slice(0, 2).join(" / ")})`);
  }
  check(`[${name}] mọi chữ và nút hiện sẵn ở trang chủ, hai trang sản phẩm, về Aegis, liên hệ`, bad.length === 0, bad.join(" | "));
  await ctx.close();
}

/* 8. Công cụ miễn phí: danh mục, lối vào trên trang chủ, chạy thử từng công cụ, form đặt lịch, cổng API */
{
  const { runToolsQa } = await import("./qa-tools.mjs");
  const { seoSample } = await runToolsQa({ browser, baseUrl, check, seoLive, planLive });
  // Công cụ Marketing và báo cáo gửi qua email; dùng lại một trả lời thật của cổng kiểm tra website cho trang báo cáo
  const { runMoreToolsQa } = await import("./qa-tools-more.mjs");
  await runMoreToolsQa({ browser, baseUrl, check, planLive, seoSample });
}

await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} kiểm tra đạt`);
process.exit(failed.length ? 1 : 0);
