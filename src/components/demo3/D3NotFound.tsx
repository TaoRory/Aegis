import Link from "next/link";

import { siteHref } from "@/content/main/routes";
import { mainChrome } from "@/content/main/shell";

import { D3Shell } from "./D3Shell";

/**
 * Trang không tìm thấy của website chính: dùng ở not-found trong nhóm route và ở not-found chung của site
 * (địa chỉ không khớp route nào; bọc thêm vỏ .d2 .d3 ở src/app/not-found.tsx).
 * Không biết người xem đến từ ngôn ngữ nào nên ghi cả hai, tiếng Việt trước; hai nút về hai trang chủ.
 */
export function D3NotFound() {
  return (
    <D3Shell chrome={mainChrome("vi")}>
      <section aria-labelledby="d2-404-title" className="d2-wrap d2-pagehead pb-(--d2-section)" data-d2-404>
        <h1 id="d2-404-title" className="d2-display d2-two-tone max-w-[14em]">
          Không có trang này. <span>Có thể đường dẫn đã đổi hoặc gõ nhầm.</span>
        </h1>
        <p lang="en" className="d2-lead mt-6">
          This page isn&apos;t here. The link may have changed or been mistyped.
        </p>
        <div className="d2-hero-actions">
          <Link href={siteHref("vi")} className="d2-btn d2-btn-primary">
            Về trang chủ
          </Link>
          <Link href={siteHref("en")} lang="en" className="d2-btn d2-btn-line">
            Back to home (English)
          </Link>
        </div>
      </section>
    </D3Shell>
  );
}
