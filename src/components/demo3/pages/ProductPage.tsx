import type { CSSProperties } from "react";

import { getMain, getProduct, otherProduct } from "@/content/main";
import { homeCopy } from "@/content/main/home";
import type { ProductId } from "@/content/main/products";
import { siteHref, type SiteLang } from "@/content/main/routes";
import { mainChrome } from "@/content/main/shell";

import { D3Btn } from "../D3Btn";
import { Check } from "../D3Icons";
import { D3Link } from "../D3Link";
import { ServiceMock } from "../D3ServicesPages";
import { D3Shell } from "../D3Shell";
import { Rise } from "../fx/Rise";
import { SplitReveal } from "../fx/SplitReveal";
import { ArrowSwap } from "../HomeArrowSwap";
import { PartnerWall } from "../PartnerWall";
import { MainFinal } from "./MainFinal";

/**
 * Trang một sản phẩm của bản 2.0 ("webapp" hoặc "marketing"). Mỗi khối trả lời một câu hỏi của khách:
 * đầu trang (đây là gì) → hàng logo (ai đã tin) → [web app] các điểm chạm: chuyện đang xảy ra hằng ngày ↔ thứ Aegis có thể xây
 * → Aegis nhận làm gì → [marketing] "bạn có thấy quen không" → khối nhấn (web app: bạn sở hữu gì; marketing: ai chi ngân sách)
 * → các bước → dẫn sang sản phẩm còn lại → lời mời.
 *
 * Bố cục dùng CHỮ và ĐƯỜNG KẺ, không dùng thẻ hộp (góp ý 2026-12-06: các hộp và chữ tô khi cuộn trông như AI làm):
 * mỗi phần một kiểu hàng khác nhau (bảng ba cột theo nhóm, danh sách tên ↔ mô tả, câu lớn hai sắc độ, dòng thời gian đánh số).
 * Tấm tối duy nhất của trang là khối nhấn. Chuyển động: tiêu đề hiện theo dòng, hàng trồi lên so le, đường kẻ của các bước vẽ dần.
 * Nút "Nhận tư vấn" mang `?dv=` để form chọn sẵn hạng mục.
 */
export function ProductPage({ lang, id }: { lang: SiteLang; id: ProductId }) {
  const t = getMain(lang);
  const product = getProduct(lang, id);
  const other = otherProduct(id);
  const contact = `${siteHref(lang, "contact")}?dv=${product.preset}`;

  return (
    <D3Shell chrome={mainChrome(lang, id)}>
      <header className="d2-wrap d2-pagehead d2-svc-head d3-svc-hero">
        <div>
          <p className="d2-small font-semibold text-muted">{product.label ?? product.name}</p>
          <SplitReveal as="h1" trigger="load" className="d2-display d3-lines d3-product-title mt-5">
            {product.title}
          </SplitReveal>
          <Rise as="p" index={1} className="d2-lead mt-6">
            {product.lead}
          </Rise>
          <Rise index={2} className="d2-hero-actions">
            <D3Btn href={contact}>{t.cta}</D3Btn>
          </Rise>
        </div>
        <Rise kind="pop" index={1} data-stage-host="">
          <ServiceMock t={t} id={product.mock} label />
        </Rise>
      </header>

      <PartnerWall lang={lang} variant="row" />

      {/* Các điểm chạm: chuyện đang xảy ra (chữ lớn) ↔ thứ Aegis có thể xây (chữ thường), gom theo người chạm vào phần mềm */}
      {product.touch && (
        <section className="d2-wrap d2-section-tight" aria-labelledby="d3-touch-title">
          <div className="d2-split-head">
            <SplitReveal as="h2" id="d3-touch-title" className="d2-h2 d3-lines max-w-[15em]">
              {product.touch.title}
            </SplitReveal>
            <p className="d2-lead">{product.touch.lead}</p>
          </div>
          <div className="d3-touch">
            {product.touch.groups.map((group) => (
              <div key={group.who} className="d3-touch-group">
                <h3 className="d3-touch-who">{group.who}</h3>
                <ul>
                  {group.items.map((item, i) => (
                    <Rise as="li" key={item.moment} index={i}>
                      <span className="d3-touch-moment">{item.moment}</span>
                      <span className="d3-touch-build">{item.build}</span>
                    </Rise>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <p className="d3-touch-note">{product.touch.note}</p>
        </section>
      )}

      {/* Aegis nhận làm gì: tiêu đề đứng bên trái, mỗi đầu việc một hàng tên ↔ mô tả */}
      <section className="d2-wrap d2-section-tight" aria-labelledby="d3-scope-title">
        <div className="d2-split">
          <SplitReveal as="h2" id="d3-scope-title" className="d2-h2 d3-lines">
            {product.scopeTitle}
          </SplitReveal>
          <dl className="d3-scope">
            {product.scope.map((item, i) => (
              <Rise key={item.name} index={i}>
                <dt>{item.name}</dt>
                <dd>{item.text}</dd>
              </Rise>
            ))}
          </dl>
        </div>
      </section>

      {/* Bạn có thấy quen không: ba câu lớn, không khung */}
      {product.fit && (
        <section className="d2-wrap d2-section-tight" aria-labelledby="d3-fit-title">
          <h2 id="d3-fit-title" className="d2-small font-semibold text-muted">
            {product.fit.title}
          </h2>
          <ul className="d3-familiar">
            {product.fit.items.map((item, i) => (
              <Rise as="li" key={item} index={i}>
                {item}
              </Rise>
            ))}
          </ul>
        </section>
      )}

      <section className="d2-wrap d2-section-tight" aria-labelledby="d2-promise-title">
        <Rise kind="pop" className="d2-promise d3-promise" data-d2-tone="dark" data-solo={product.handover ? undefined : "true"}>
          <div>
            <h2 id="d2-promise-title" className="d2-small font-semibold text-muted">
              {product.block.label}
            </h2>
            <SplitReveal as="p" className="d2-h2 d3-lines mt-4 max-w-[20em]">
              {product.block.title}
            </SplitReveal>
            {product.block.text && <p className="d2-lead mt-6">{product.block.text}</p>}
            <D3Btn href={contact} className="mt-8">
              {t.cta}
            </D3Btn>
          </div>
          {product.handover && (
            <div className="d3-handed">
              <p id="d3-handed-title" className="d2-small font-semibold text-muted">
                {product.block.listLabel}
              </p>
              <ul aria-labelledby="d3-handed-title">
                {product.handover.map((item, i) => (
                  <li key={item} style={{ "--i": i } as CSSProperties}>
                    <span className="d2-tick" aria-hidden>
                      <Check />
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Rise>
      </section>

      {/* Các bước: một dòng thời gian đánh số (số ở đây có nghĩa thứ tự), đường kẻ trên mỗi bước vẽ dần từ trái sang */}
      <section className="d2-wrap d2-section-tight" aria-labelledby="d3-steps-title">
        <SplitReveal as="h2" id="d3-steps-title" className="d2-h2 d3-lines max-w-[16em]">
          {product.stepsTitle}
        </SplitReveal>
        <ol className="d3-timeline" style={{ "--n": product.steps.length } as CSSProperties}>
          {product.steps.map((step, index) => (
            <Rise as="li" key={step.title} index={index}>
              <span className="d3-timeline-no" aria-hidden>
                {index + 1}
              </span>
              <h3 className="d2-h3">{step.title}</h3>
              <p>{step.text}</p>
            </Rise>
          ))}
        </ol>
      </section>

      <section className="d2-wrap d2-section-tight" aria-label={homeCopy[lang].duo.title}>
        <Rise as={D3Link} href={siteHref(lang, other)} className="d3-next-product" data-cursor="open">
          <span className="d3-next-product-title">{product.next.title}</span>
          <span className="d3-next-product-link">
            {product.next.link}
            <ArrowSwap />
          </span>
        </Rise>
      </section>

      <MainFinal lang={lang} product={other} />
    </D3Shell>
  );
}
