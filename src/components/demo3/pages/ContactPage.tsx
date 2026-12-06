import { ContactWizard } from "@/components/contact/ContactWizard";
import { contactCopy } from "@/content/main/pages";
import type { SiteLang } from "@/content/main/routes";
import { mainChrome } from "@/content/main/shell";
import { isLeadDeliveryConfigured } from "@/lib/leads/deliver";

import { D3Shell } from "../D3Shell";
import { SplitReveal } from "../fx/SplitReveal";

/**
 * Trang liên hệ bản 2.0. Form gửi thật qua src/lib/leads (email + Slack), không giả lập thành công.
 * Hiện dùng form từng bước sẵn có (câu hỏi theo hạng mục cũ); luồng câu hỏi theo ba sản phẩm sẽ thay vào khi chữ được duyệt.
 * Chuyển động chỉ ở phần đầu trang; form không thêm hiệu ứng: đây là chỗ người ta làm việc.
 */
export function ContactPage({ lang }: { lang: SiteLang }) {
  const t = contactCopy[lang];
  return (
    <D3Shell chrome={mainChrome(lang, "contact")}>
      <section aria-labelledby="d2-contact-title" className="d2-wrap d2-pagehead pb-(--d2-section)">
        <div className="d3-contact-head">
          <SplitReveal as="h1" id="d2-contact-title" trigger="load" className="d2-h2 max-w-[16em]">
            {t.title}
          </SplitReveal>
          <p className="d2-lead">{t.lead}</p>
        </div>
        <div className="mt-12">
          <ContactWizard isConfigured={isLeadDeliveryConfigured()} lang={lang} sheetCode="" />
        </div>
      </section>
    </D3Shell>
  );
}
