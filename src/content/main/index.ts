import { getD3, type D3Dict, type D3ServiceId } from "@/content/demo3";

import { aboutCopy } from "./about";
import { homeCopy } from "./home";
import { productCopy, type ProductId } from "./products";
import type { SiteLang } from "./routes";

/**
 * Nội dung bản 2.0, gộp cho các component dùng lại của website chính.
 *
 * Nhiều component (màn đầu, cảnh "tài sản lớn lên", đội ngũ, mô hình minh hoạ) nhận một từ điển kiểu D3Dict.
 * `getMain` lấy từ điển đang chạy (getD3) rồi THAY các chữ bản 2.0 đổi (lời chào hàng, nhãn ba nút, nhãn hai lối),
 * nên các component đó dùng lại nguyên vẹn. Chữ mới nằm ở home.ts / products.ts cùng thư mục; chữ dùng lại vẫn ở demo2.ts.
 * Khi các trang cũ bị gỡ, chép phần còn dùng từ demo2.ts sang đây để thư mục này tự đứng.
 */
const dicts = new Map<SiteLang, D3Dict>();

export function getMain(lang: SiteLang): D3Dict {
  const cached = dicts.get(lang);
  if (cached) return cached;
  const base = getD3(lang);
  const h = homeCopy[lang];
  const a = aboutCopy[lang];
  const paths = base.x.home.story.paths;
  const story = { ...base.home.story, muted: h.storyTitle[1], ...h.storyLegend, milestones: h.milestones };
  const dict: D3Dict = {
    ...base,
    cta: h.cta,
    chrome: { ...base.chrome, custom: h.aiLabel },
    about: {
      ...base.about,
      title: a.title,
      statement: a.statement,
      story: [
        { ...base.about.story[0], text: a.problem },
        { ...base.about.story[1], text: a.mission },
      ],
      values: base.about.values.map((value, i) => ({ ...value, description: a.values[i] ?? value.description })),
      promiseLabel: a.promiseLabel,
      promise: a.promise,
    },
    home: { ...base.home, story, h1: h.hero.h1, lead: h.hero.lead, secondary: h.hero.secondary, assetLabel: h.hero.assetLabel, planNotes: h.hero.notes, seePlan: h.hero.seeMode },
    plans: { ...base.plans, items: base.plans.items.map((plan) => ({ ...plan, name: h.hero.modes[plan.id] })) },
    // Mô hình "phiếu yêu cầu": ba nhãn gói cũ (Own · Grow · Amplify) đổi thành hai sản phẩm
    mock: { ...base.mock, brief: { ...base.mock.brief, chips: [h.storyChips.site, h.storyChips.marketing] } },
    x: {
      ...base.x,
      home: {
        ...base.x.home,
        story: { ...base.x.home.story, ink: h.storyTitle[0], paths: { site: { ...paths.site, plans: h.storyChips.site, flat: h.storyLegend.flat }, marketing: { ...paths.marketing, plans: h.storyChips.marketing } } },
      },
    },
  };
  dicts.set(lang, dict);
  return dict;
}

/** Một sản phẩm, đã ghép chữ riêng (products.ts, gồm cả các bước làm việc) với danh sách bàn giao lấy từ từ điển đang chạy */
export function getProduct(lang: SiteLang, id: ProductId) {
  const t = getMain(lang);
  const copy = productCopy[lang][id];
  if (id === "webapp") {
    return { id, ...copy, mock: "web" as D3ServiceId, preset: "web", handover: t.own.items.map((item) => item.name) };
  }
  return { id, ...copy, mock: "social" as D3ServiceId, preset: "marketing", handover: null };
}

export type MainProduct = ReturnType<typeof getProduct>;
export const PRODUCT_IDS: ProductId[] = ["webapp", "marketing"];
export const otherProduct = (id: ProductId): ProductId => (id === "webapp" ? "marketing" : "webapp");
