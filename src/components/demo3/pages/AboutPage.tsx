import type { CSSProperties } from "react";

import { getMain } from "@/content/main";
import { productCopy } from "@/content/main/products";
import { siteHref, type SiteLang } from "@/content/main/routes";
import { mainChrome } from "@/content/main/shell";

import { AboutTeam } from "../AboutTeam";
import { AboutValues } from "../AboutValues";
import { PageHead } from "../D3Bits";
import { D3Btn } from "../D3Btn";
import { Check } from "../D3Icons";
import { D3Shell } from "../D3Shell";
import { Rise } from "../fx/Rise";
import { SplitReveal } from "../fx/SplitReveal";
import { PartnerWall } from "../PartnerWall";
import { MainFinal } from "./MainFinal";

/**
 * Trang Về Aegis của bản 2.0: cùng nội dung đã xác nhận với trang Giới thiệu đang chạy (D3About), thêm hàng logo đối tác;
 * câu tuyên bố hiện theo dòng thay cho tô dần từng từ; nút trong tấm tối dẫn sang trang web app (trang "Quy trình" không còn ở bản 2.0).
 */
export function AboutPage({ lang }: { lang: SiteLang }) {
  const t = getMain(lang);
  const { about, own } = t;
  return (
    <D3Shell chrome={mainChrome(lang, "about")}>
      <PageHead title={about.title} />
      <section className="d2-wrap d2-section-tight" aria-label={about.title}>
        {/* Câu tuyên bố hiện theo dòng. Bản đang chạy tô dần từng từ theo cuộn (AboutStatement); bản 2.0 bỏ kiểu tô chữ đó. */}
        <SplitReveal as="p" className="d2-statement d3-fill d3-lines">
          {about.statement}
        </SplitReveal>
        <dl className="d2-two-col d3-about-story">
          {about.story.map((item, i) => (
            <Rise key={item.label} index={i} className="d2-story-item">
              <dt className="d2-h3">{item.label}</dt>
              <dd className="mt-3 text-muted">{item.text}</dd>
            </Rise>
          ))}
        </dl>
      </section>

      <PartnerWall lang={lang} variant="row" />

      <section className="d2-wrap d2-section-tight" aria-labelledby="d2-promise-title">
        <Rise kind="pop" className="d2-promise d3-promise" data-d2-tone="dark">
          <div>
            <h2 id="d2-promise-title" className="d2-small font-semibold text-muted">
              {about.promiseLabel}
            </h2>
            <SplitReveal as="p" className="d2-h2 d3-lines mt-4 max-w-[18em]">
              {about.promise}
            </SplitReveal>
            <D3Btn href={siteHref(lang, "webapp")} className="mt-8">
              {productCopy[lang].webapp.name}
            </D3Btn>
          </div>
          <div className="d3-handed">
            <p id="d3-handed-title" className="d2-small font-semibold text-muted">
              {own.note}
            </p>
            <ul aria-labelledby="d3-handed-title">
              {own.items.map((item, i) => (
                <li key={item.name} style={{ "--i": i } as CSSProperties}>
                  <span className="d2-tick" aria-hidden>
                    <Check />
                  </span>
                  <span>{item.name}</span>
                </li>
              ))}
            </ul>
          </div>
        </Rise>
      </section>

      <section className="d2-wrap d2-section" aria-labelledby="d2-values-title">
        <div className="d2-split">
          <SplitReveal as="h2" id="d2-values-title" className="d2-h2 d3-lines">
            {about.valuesLabel}
          </SplitReveal>
          <AboutValues items={about.values} />
        </div>
      </section>
      <AboutTeam t={t} />
      <MainFinal lang={lang} />
    </D3Shell>
  );
}
