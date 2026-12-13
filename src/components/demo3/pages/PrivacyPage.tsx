import { siteHref, type SiteLang } from "@/content/main/routes";
import { isLive, mainChrome } from "@/content/main/shell";
import { privacyCopy, type PolicyWhen } from "@/content/main/tools/privacy";
import { planProvider } from "@/lib/tools/plan-ai";
import { isReportConfigured } from "@/lib/tools/report-store";

import { isAnalyticsOn } from "../Analytics";
import { D3Link } from "../D3Link";
import { D3Shell } from "../D3Shell";
import { SplitReveal } from "../fx/SplitReveal";

/**
 * Chính sách bảo mật. Mục gắn với một tính năng (công cụ, đo lường) chỉ hiện khi tính năng đó đang bật,
 * để trang luôn nói đúng những gì website đang làm.
 */
export function PrivacyPage({ lang }: { lang: SiteLang }) {
  const copy = privacyCopy[lang];
  const plan = isLive("toolPlan") ? planProvider() : null;
  const on: Record<PolicyWhen, boolean> = {
    toolSeo: isLive("toolSeo"),
    toolTech: isLive("toolTech"),
    toolCost: isLive("toolCost"),
    toolPlanOpenai: plan === "openai",
    toolPlanGateway: plan === "gateway",
    report: isReportConfigured(),
    analytics: isAnalyticsOn,
  };

  return (
    <D3Shell chrome={mainChrome(lang, "privacy")}>
      <header className="d2-wrap d2-pagehead">
        <SplitReveal as="h1" trigger="load" className="d2-h2 d3-lines">
          {copy.title}
        </SplitReveal>
        <p className="d2-lead mt-5">{copy.lead}</p>
        <p className="d3-tool-hint mt-4">{copy.updated}</p>
      </header>

      <div className="d2-wrap">
        <div className="d3-policy mt-10">
          {copy.sections.map((section) => (
            <section key={section.title}>
              <h2 className="d2-h3">{section.title}</h2>
              {section.body?.map((line) => {
                const text = typeof line === "string" ? line : on[line.when] ? line.text : null;
                return text ? <p key={text}>{text}</p> : null;
              })}
              {section.items && (
                <ul>
                  {section.items
                    .filter((item) => !item.when || on[item.when])
                    .map((item) => (
                      <li key={item.name}>
                        <strong>{item.name}.</strong> {item.text}
                      </li>
                    ))}
                </ul>
              )}
            </section>
          ))}
          <section>
            <h2 className="d2-h3">{copy.contact.title}</h2>
            <p>
              {copy.contact.body} <D3Link href={siteHref(lang, "contact")}>{copy.contact.link}</D3Link>.
            </p>
          </section>
        </div>
      </div>
    </D3Shell>
  );
}
