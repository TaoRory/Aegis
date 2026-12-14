import { Suspense } from "react";

import { siteHref, type SiteLang } from "@/content/main/routes";
import { isLive, mainChrome } from "@/content/main/shell";
import { hubCopy, TOOL_ROUTE, toolUi } from "@/content/main/tools/hub";
import { planCopy } from "@/content/main/tools/marketing";
import { reportCopy } from "@/content/main/tools/report";
import { seoCopy } from "@/content/main/tools/seo";
import { costCopy } from "@/content/main/tools/team-cost";
import { techCopy } from "@/content/main/tools/technology";
import { fill } from "@/lib/fill";
import { REPORT_TTL_DAYS, REPORT_TTL_SECONDS, type StoredReport } from "@/lib/tools/report";
import { loadReport } from "@/lib/tools/report-store";

import { D3Link } from "../D3Link";
import { D3Shell } from "../D3Shell";
import { CostResult } from "../tools/CostResult";
import { PlanResult } from "../tools/PlanResult";
import { PrintButton } from "../tools/PrintButton";
import { SeoResult } from "../tools/SeoResult";
import { TechResult } from "../tools/TechResult";

/**
 * Trang báo cáo khách tự xin qua email (/bao-cao/<mã>, /en/report/<mã>). Trang riêng: noindex, không vào sitemap, không có liên kết
 * nào trên website dẫn tới, không nạp mã đo lường (xem Analytics.tsx). Khung trang là tĩnh; phần báo cáo đọc từ kho lưu theo từng
 * yêu cầu nên nằm trong <Suspense> (quy tắc của cacheComponents). Báo cáo hết hạn hoặc sai mã thì nói rõ ngay tại chỗ.
 * Kết quả do đúng các khối của trang công cụ dựng lại; công cụ chấm trên trình duyệt thì chấm lại từ dữ liệu đã lưu.
 */
export function ReportPage({ lang, params }: { lang: SiteLang; params: Promise<{ id: string }> }) {
  return (
    <D3Shell chrome={mainChrome(lang, "home")}>
      <Suspense
        fallback={
          <div className="d2-wrap d2-pagehead">
            <p className="d2-lead" role="status">
              {reportCopy[lang].page.loading}
            </p>
          </div>
        }
      >
        <ReportBody lang={lang} params={params} />
      </Suspense>
    </D3Shell>
  );
}

async function ReportBody({ lang, params }: { lang: SiteLang; params: Promise<{ id: string }> }) {
  const { id } = await params;
  const report = await loadReport(id);
  const copy = reportCopy[lang].page;

  if (!report) {
    return (
      <section className="d2-wrap d2-pagehead pb-(--d2-section)" data-report="missing">
        <h1 className="d2-h2 max-w-[17em]">{copy.missingTitle}</h1>
        <p className="d2-lead mt-5">{fill(copy.missingBody, { days: REPORT_TTL_DAYS })}</p>
        <div className="d2-hero-actions">
          <D3Link href={siteHref(lang, "tools")} className="d2-btn d3-btn d2-btn-primary">
            {copy.toTools}
          </D3Link>
        </div>
      </section>
    );
  }

  const { data } = report;
  const route = TOOL_ROUTE[data.tool];
  const date = new Intl.DateTimeFormat(lang === "vi" ? "vi-VN" : "en-GB", { dateStyle: "long", timeZone: "Asia/Ho_Chi_Minh" });
  const created = new Date(report.createdAt);
  const known = !Number.isNaN(created.getTime());

  return (
    <>
      <header className="d2-wrap d2-pagehead" data-report={data.tool}>
        <p className="d2-small font-semibold text-muted">{copy.kicker}</p>
        <h1 className="d2-h2 mt-5 max-w-[17em]">{hubCopy[lang].tools[data.tool].name}</h1>
        {known && (
          <p className="d3-tool-hint mt-4">
            {fill(copy.saved, { date: date.format(created) })} {fill(copy.expires, { date: date.format(new Date(created.getTime() + REPORT_TTL_SECONDS * 1000)) })}
          </p>
        )}
        <p className="d3-tool-hint mt-2">{copy.privateNote}</p>
      </header>

      <div className="d2-wrap d3-tool-wrap">
        <div className="d3-tool">
          <section className="d3-tool-result" aria-labelledby="report-result">
            <ReportResult lang={lang} data={data} />
            <div className="d3-tool-actions" data-tool-noprint="">
              <PrintButton label={copy.print} />
              {isLive(route) && (
                <D3Link href={siteHref(lang, route)} className="d2-btn d3-btn d2-btn-line">
                  {copy.rerun}
                </D3Link>
              )}
            </div>
          </section>
        </div>
      </div>
    </>
  );
}

function ReportResult({ lang, data }: { lang: SiteLang; data: StoredReport["data"] }) {
  const ui = toolUi[lang];
  const headingId = "report-result";
  switch (data.tool) {
    case "seo":
      return (
        <SeoResult
          headingId={headingId}
          lang={lang}
          summary={data.summary}
          copy={seoCopy[lang]}
          ui={ui}
          utc
          // Trang báo cáo không có form: mục phân tích chuyên sâu dẫn tới trang Liên hệ
          deepAction={() => (
            <D3Link href={siteHref(lang, "contact")} className="d2-btn d3-btn d2-btn-line">
              {seoCopy[lang].deep.cta}
            </D3Link>
          )}
        />
      );
    case "tech":
      // Chi phí mỗi giờ không rời trình duyệt của khách nên bản lưu chỉ có giờ công, không có số tiền
      return <TechResult lang={lang} copy={techCopy[lang]} ui={ui} answers={data.tech.answers} tasks={data.tech.tasks} reviewHours={data.tech.reviewHours} hourlyCost={null} headingId={headingId} />;
    case "cost":
      return <CostResult lang={lang} copy={costCopy[lang]} ui={ui} input={data.cost} headingId={headingId} />;
    case "plan":
      return <PlanResult copy={planCopy[lang]} ui={ui} input={data.input} plan={data.plan} headingId={headingId} />;
  }
}
