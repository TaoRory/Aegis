import type { SiteLang } from "@/content/main/routes";
import { siteHref } from "@/content/main/routes";
import { isLive, mainChrome } from "@/content/main/shell";
import { hubCopy, TOOL_IDS, TOOL_ROUTE } from "@/content/main/tools/hub";

import { D3Btn } from "../D3Btn";
import { D3Shell } from "../D3Shell";
import { Rise } from "../fx/Rise";
import { SplitReveal } from "../fx/SplitReveal";
import { MainFinal } from "./MainFinal";

/**
 * Danh mục công cụ miễn phí. Mỗi công cụ một hàng: câu hỏi của chủ doanh nghiệp, lời dẫn, nút mở, và ba dòng so sánh
 * (cần nhập gì, mất bao lâu, giới hạn). Chỉ liệt kê công cụ ĐÃ MỞ (khoá có trong SITE_LIVE): không có mục "sắp ra mắt".
 */
export function ToolsHubPage({ lang }: { lang: SiteLang }) {
  const copy = hubCopy[lang];
  const live = TOOL_IDS.filter((id) => isLive(TOOL_ROUTE[id]));

  return (
    <D3Shell chrome={mainChrome(lang, "tools")}>
      <header className="d2-wrap d2-pagehead">
        <SplitReveal as="h1" trigger="load" className="d2-display d3-lines d3-product-title max-w-[14em]">
          {copy.title}
        </SplitReveal>
        <Rise as="p" index={1} className="d2-lead mt-6">
          {copy.lead}
        </Rise>
      </header>

      <section className="d2-wrap d2-section-tight" aria-label={copy.title}>
        <ul className="d3-tools-list">
          {live.map((id, index) => {
            const tool = copy.tools[id];
            return (
              <Rise as="li" key={id} index={index} className="d3-tools-item" data-tool={id}>
                <div>
                  <p className="d2-small font-semibold text-muted">{tool.label}</p>
                  <h2 className="d3-tools-q">{tool.question}</h2>
                  <p className="d2-lead">{tool.lead}</p>
                  <div className="d2-hero-actions">
                    <D3Btn href={siteHref(lang, TOOL_ROUTE[id])}>{tool.cta}</D3Btn>
                  </div>
                </div>
                <dl className="d3-tools-facts">
                  <div>
                    <dt>{copy.facts.needs}</dt>
                    <dd>{tool.needs}</dd>
                  </div>
                  <div>
                    <dt>{copy.facts.time}</dt>
                    <dd>{tool.time}</dd>
                  </div>
                  <div>
                    <dt>{copy.facts.limit}</dt>
                    <dd>{tool.limit}</dd>
                  </div>
                </dl>
              </Rise>
            );
          })}
        </ul>
      </section>

      <MainFinal lang={lang} />
    </D3Shell>
  );
}
