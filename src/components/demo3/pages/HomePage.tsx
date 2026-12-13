import { getMain, PRODUCT_IDS } from "@/content/main";
import { homeCopy } from "@/content/main/home";
import { productCopy } from "@/content/main/products";
import { siteHref, type SiteLang } from "@/content/main/routes";
import { isLive, mainChrome } from "@/content/main/shell";
import { HOME_ENTRIES, hubCopy, TOOL_ROUTE } from "@/content/main/tools/hub";

import { AboutTeam } from "../AboutTeam";
import { D3Asset } from "../D3Asset";
import { D3Btn } from "../D3Btn";
import { D3Link } from "../D3Link";
import { D3Shell } from "../D3Shell";
import { D3Story } from "../D3Story";
import { Magnetic } from "../fx/Magnetic";
import { Rise } from "../fx/Rise";
import { SplitReveal } from "../fx/SplitReveal";
import { HeroStage } from "../HeroStage";
import { ArrowSwap } from "../HomeArrowSwap";
import { PartnerWall } from "../PartnerWall";
import { MainFinal } from "./MainFinal";

/**
 * Trang chủ bản 2.0. Hướng hiện tại (chủ dự án, 2026-12-05): đưa HAI việc lên trước
 * "tư vấn, xây web app = tài sản số của doanh nghiệp" và "marketing thuê ngoài". Đào tạo AI tạm ẩn.
 *
 * Phân cảnh: màn đầu (lời chào hàng + khối "tài sản số" ba nút) → tường logo đối tác → cảnh ghim "tài sản lớn lên" (hai lối: web app / marketing)
 * → hai việc Aegis làm (hai cột chữ lớn ngăn bằng đường kẻ, không dùng thẻ hộp) → lối vào công cụ miễn phí (chỉ công cụ đã mở)
 * → đội ngũ → lời mời cuối.
 * Các khối dùng lại nguyên component của website đang chạy; chữ đổi qua `getMain` (xem src/content/main/index.ts).
 */
export function HomePage({ lang }: { lang: SiteLang }) {
  const t = getMain(lang);
  const copy = homeCopy[lang];
  const webapp = siteHref(lang, "webapp");
  const marketing = siteHref(lang, "marketing");
  const hub = hubCopy[lang];
  // Ba lối vào (Website, Marketing, Công nghệ): mỗi lối dẫn tới công cụ đầu tiên đang mở của nó; chưa mở thì ẩn
  const tools = isLive("tools") ? HOME_ENTRIES.flatMap((ids) => ids.filter((id) => isLive(TOOL_ROUTE[id])).slice(0, 1)) : [];

  return (
    <D3Shell chrome={mainChrome(lang, "home")}>
      {/* 1. Màn đầu: cùng dấu data-hero với D3Hero để HeroStage điều khiển cảnh mở */}
      <HeroStage labelledBy="d2-hero-title">
        <h1 id="d2-hero-title" data-hero="title" data-split="" className="split-reveal d2-display max-w-[15em]">
          {/* Hai sắc độ: nửa đầu tông phụ, nửa sau màu mực (không dùng khối Aqua sau chữ như website đang chạy) */}
          <span className="d3-h1-quiet">{t.home.h1[0]}</span> {t.home.h1[1]}
        </h1>
        <div className="d2-hero-row">
          <p className="d2-lead" data-hero="rise">
            {t.home.lead}
          </p>
          <div className="d2-hero-actions">
            <span data-hero="rise" className="d3-hero-cta">
              <Magnetic strength={0.3}>
                <D3Btn href={siteHref(lang, "contact")}>{t.cta}</D3Btn>
              </Magnetic>
            </span>
            <span data-hero="rise" className="d3-hero-cta">
              <D3Btn href={webapp} tone="line">
                {t.home.secondary}
              </D3Btn>
            </span>
          </div>
        </div>
        <D3Asset t={t} planLinks={{ own: webapp, grow: webapp, amplify: marketing }} />
      </HeroStage>

      {/* 2. Thương hiệu đã đồng hành: chỉ logo */}
      <PartnerWall lang={lang} />

      {/* 3. Website đứng yên, tài sản lớn lên */}
      <D3Story t={t} />

      {/* 4. Hai việc Aegis làm: mỗi cột dẫn tới trang riêng */}
      <section aria-labelledby="d3-duo-title" className="d2-wrap d2-section-tight">
        <div className="d2-split-head">
          <SplitReveal as="h2" id="d3-duo-title" className="d2-h2 d3-lines">
            {copy.duo.title}
          </SplitReveal>
          <p className="d2-lead">{copy.duo.lead}</p>
        </div>
        <div className="d3-duo">
          {PRODUCT_IDS.map((id, index) => {
            const product = productCopy[lang][id];
            return (
              <Rise as={D3Link} key={id} index={index} href={siteHref(lang, id)} className="d3-duo-item" data-product={id} data-cursor="open">
                <span className="d3-duo-name">{product.name}</span>
                <span className="d3-duo-line">{product.line}</span>
                <span className="d3-duo-open">
                  {copy.duo.open}
                  <ArrowSwap />
                </span>
              </Rise>
            );
          })}
        </div>
      </section>

      {/* 5. Lối vào công cụ miễn phí: khách tự xem kết quả trước, rồi mới quyết định có cần tư vấn */}
      {tools.length > 0 && (
        <section aria-labelledby="d3-entry-title" className="d2-wrap d2-section-tight">
          <div className="d2-split-head">
            <SplitReveal as="h2" id="d3-entry-title" className="d2-h2 d3-lines">
              {hub.home.title}
            </SplitReveal>
            <p className="d2-lead">{hub.home.lead}</p>
          </div>
          <div className="d3-entries">
            {tools.map((id, index) => {
              const tool = hub.tools[id];
              return (
                <Rise as={D3Link} key={id} index={index} href={siteHref(lang, TOOL_ROUTE[id])} className="d3-entry" data-tool={id} data-cursor="open">
                  <span className="d3-entry-label">{tool.label}</span>
                  <span className="d3-entry-q">{tool.question}</span>
                  <span className="d3-entry-line">{tool.lead}</span>
                  <span className="d3-duo-open">
                    {tool.cta}
                    <ArrowSwap />
                  </span>
                </Rise>
              );
            })}
          </div>
          <p className="d3-entries-all">
            <D3Link href={siteHref(lang, "tools")} className="d3-next-product-link">
              {hub.home.all}
              <ArrowSwap />
            </D3Link>
          </p>
        </section>
      )}

      {/* 6. Đội ngũ */}
      <AboutTeam t={t} />

      <MainFinal lang={lang} />
    </D3Shell>
  );
}
