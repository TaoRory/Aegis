import { getMain } from "@/content/main";
import { homeCopy } from "@/content/main/home";
import { productCopy, type ProductId } from "@/content/main/products";
import { siteHref, type SiteLang } from "@/content/main/routes";

import { D3Link } from "../D3Link";
import { FinalStage } from "../FinalStage";
import { Rise } from "../fx/Rise";
import { SplitReveal } from "../fx/SplitReveal";
import { ArrowSwap } from "../HomeArrowSwap";

/**
 * Lời mời cuối trang của bản 2.0: cùng tấm tối và nền "bó sợi" với website đang chạy (FinalStage),
 * nhưng ô trái dẫn tới MỘT sản phẩm (không còn trang dự án), ô phải dẫn tới form.
 * `product`: sản phẩm hiện ở ô trái. Trang sản phẩm truyền sản phẩm CÒN LẠI để không mời người ta quay lại trang đang đọc.
 */
export function MainFinal({ lang, product = "webapp" }: { lang: SiteLang; product?: ProductId }) {
  const copy = homeCopy[lang].final;
  const item = productCopy[lang][product];
  return (
    <section aria-labelledby="d2-final-title" className="d3-final">
      <FinalStage labels={getMain(lang).x.shell.final}>
        <div className="d2-wrap d3-final-inner">
          <SplitReveal as="h2" id="d2-final-title" className="d2-display">
            {copy.title}
          </SplitReveal>
          <div className="d2-final">
            <Rise as={D3Link} kind="pop" href={siteHref(lang, product)}>
              <span className="d2-final-title">
                {item.name}
                <ArrowSwap />
              </span>
              <p className="text-muted">{item.finalLine}</p>
            </Rise>
            <Rise as={D3Link} kind="pop" index={1} href={siteHref(lang, "contact")}>
              <span className="d2-final-title">
                {copy.call}
                <ArrowSwap />
              </span>
              <p>{copy.callLine}</p>
            </Rise>
          </div>
        </div>
      </FinalStage>
    </section>
  );
}
