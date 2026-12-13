import { wizardCopy } from "@/content/contact-copy";
import { siteHref, type SiteLang } from "@/content/main/routes";
import { mainChrome } from "@/content/main/shell";
import { hubCopy, TOOL_ROUTE, toolUi, type ToolId } from "@/content/main/tools/hub";
import { planCopy } from "@/content/main/tools/marketing";
import { seoCopy } from "@/content/main/tools/seo";
import { costCopy } from "@/content/main/tools/team-cost";
import { techCopy } from "@/content/main/tools/technology";
import { isLeadDeliveryConfigured } from "@/lib/leads/deliver";
import { isReportConfigured } from "@/lib/tools/report-store";

import { D3Link } from "../D3Link";
import { D3Shell } from "../D3Shell";
import { SplitReveal } from "../fx/SplitReveal";
import type { BookingCopy } from "../tools/BookingRequest";
import { CostCalc } from "../tools/CostCalc";
import { PlanBuilder } from "../tools/PlanBuilder";
import { SeoAudit } from "../tools/SeoAudit";
import { TechCheck } from "../tools/TechCheck";

/**
 * Trang của một công cụ miễn phí: đầu trang (câu hỏi của chủ doanh nghiệp, lời dẫn, giới hạn của công cụ) rồi tới công cụ.
 * Chữ chỉ của ngôn ngữ đang xem được chuyển xuống trình duyệt. Không thêm hiệu ứng vào vùng công cụ: đây là chỗ người ta làm việc.
 * Form đặt lịch dùng chung thông báo lỗi và trạng thái "chờ kết nối" với form liên hệ (src/content/contact-copy.ts).
 * Nút "Gửi báo cáo qua email" chỉ hiện khi máy chủ có đủ kho lưu và dịch vụ gửi email (src/lib/tools/report-store.ts).
 */
export function ToolPage({ lang, tool }: { lang: SiteLang; tool: ToolId }) {
  const entry = hubCopy[lang].tools[tool];
  const ui = toolUi[lang];
  const wizard = wizardCopy[lang];
  const booking: BookingCopy = { ...ui.booking, errors: wizard.errors, pending: wizard.pending, pendingBody: wizard.pendingBody, cannotSend: wizard.cannotSend, sending: wizard.sending };
  const shared = { lang, ui, booking, isConfigured: isLeadDeliveryConfigured(), reportEnabled: isReportConfigured() };

  return (
    <D3Shell chrome={mainChrome(lang, TOOL_ROUTE[tool])}>
      <header className="d2-wrap d2-pagehead">
        <p className="d2-small font-semibold text-muted">
          <D3Link href={siteHref(lang, "tools")} className="d3-tool-back">
            ← {ui.back}
          </D3Link>
        </p>
        <SplitReveal as="h1" trigger="load" className="d2-h2 d3-lines mt-5 max-w-[17em]">
          {entry.question}
        </SplitReveal>
        <p className="d2-lead mt-5">{entry.lead}</p>
        <p className="d3-tool-hint mt-4">{entry.limit}</p>
      </header>

      <div className="d2-wrap d3-tool-wrap">
        <noscript>
          <p className="d3-tool-notice">{ui.noJs}</p>
        </noscript>
        {tool === "seo" && <SeoAudit {...shared} copy={seoCopy[lang]} />}
        {tool === "tech" && <TechCheck {...shared} copy={techCopy[lang]} />}
        {tool === "cost" && <CostCalc {...shared} copy={costCopy[lang]} />}
        {tool === "plan" && <PlanBuilder {...shared} copy={planCopy[lang]} />}
      </div>
    </D3Shell>
  );
}
