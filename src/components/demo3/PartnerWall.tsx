import Image from "next/image";
import { Fragment, type CSSProperties } from "react";

import { Plus } from "@/components/demo1/icons";
import { partners, partnersCopy } from "@/content/main/partners";
import { siteHref, type SiteLang } from "@/content/main/routes";

import { D3Link } from "./D3Link";
import { Rise } from "./fx/Rise";
import { SplitReveal } from "./fx/SplitReveal";
import { ArrowSwap } from "./HomeArrowSwap";

/**
 * Tường logo đối tác (bản 2.0): chỉ logo, giữ màu gốc, không mô tả, không liên kết sang dự án.
 * - `variant="wall"` (mặc định, trang chủ ngay dưới màn đầu): lưới ô kẻ mảnh 4 cột × 2 hàng (điện thoại 2 cột), logo nằm giữa ô,
 *   ô cuối "Thương hiệu của bạn" dẫn tới form. Các ô trồi lên so le theo cột; trên máy có chuột, một vệt sáng đi theo con trỏ
 *   qua cả lưới (D3Cursor ghi --gx / --gy, xem partners.css). Giảm chuyển động: lưới đứng yên.
 * - `variant="row"` (trang sản phẩm, trang Về Aegis): một hàng logo nhỏ hơn, không ô kẻ, không ô mời.
 * Kích thước từng logo lấy từ nội dung (`h`, rem) để cân thị giác; thương hiệu chưa có file logo hiện tên bằng chữ.
 * `heading`: cấp tiêu đề của mục (trang chỉ có mục này thì dùng h1).
 */
/** Tên viết liền (TEDxVinUniversity) được phép xuống dòng ở chỗ đổi chữ hoa, không bị cắt giữa chữ trong ô hẹp */
function breakable(name: string) {
  return name.split(/(?<=[a-z])(?=[A-Z])/).map((part, i) => (
    <Fragment key={part}>
      {i > 0 && <wbr />}
      {part}
    </Fragment>
  ));
}

function Mark({ lang, index }: { lang: SiteLang; index: number }) {
  const item = partners[index];
  const name = item.name[lang];
  return item.logo ? (
    <Image className="d3-partner-logo" src={item.logo.src} width={item.logo.width} height={item.logo.height} alt={name} sizes="12rem" style={{ "--h": item.h } as CSSProperties} />
  ) : (
    <span className="d3-partner-word">{breakable(name)}</span>
  );
}

export function PartnerWall({ lang, variant = "wall", heading = "h2" }: { lang: SiteLang; variant?: "wall" | "row"; heading?: "h1" | "h2" }) {
  const t = partnersCopy[lang];

  if (variant === "row") {
    return (
      <section aria-label={t.label} className="d2-wrap d3-partner-strip">
        <p className="d2-small font-semibold text-muted">{t.label}</p>
        <ul className="d3-partner-row">
          {partners.map((item, index) => (
            <Rise as="li" key={item.id} index={index % 4}>
              <Mark lang={lang} index={index} />
            </Rise>
          ))}
        </ul>
      </section>
    );
  }

  return (
    <section aria-labelledby="d3-partners-title" className="d2-wrap d2-section-tight">
      <p className="d2-small font-semibold text-muted">{t.label}</p>
      <SplitReveal as={heading} id="d3-partners-title" className="d2-h2 d3-lines mt-3 max-w-[16em]">
        {t.title}
      </SplitReveal>
      <ul className="d3-partners">
        {partners.map((item, index) => (
          <Rise as="li" key={item.id} index={index % 4} className="d3-partner">
            <Mark lang={lang} index={index} />
          </Rise>
        ))}
        <Rise as="li" index={3} className="d3-partner" data-next>
          <D3Link href={siteHref(lang, "contact")} data-cursor="open">
            <span className="d3-partner-plus" aria-hidden>
              <Plus />
            </span>
            <span className="d3-partner-next">
              <span className="d3-partner-next-name">{t.next}</span>
              <span className="d3-partner-next-line">{t.nextLine}</span>
            </span>
            <ArrowSwap />
          </D3Link>
        </Rise>
      </ul>
    </section>
  );
}
