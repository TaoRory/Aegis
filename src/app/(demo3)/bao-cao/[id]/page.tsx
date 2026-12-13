import type { Metadata } from "next";

import { ReportPage } from "@/components/demo3/pages/ReportPage";
import { reportCopy } from "@/content/main/tools/report";

/** Trang riêng của từng khách: không cho lập chỉ mục, không gửi địa chỉ trang (có mã báo cáo) cho website khác qua Referer */
export const metadata: Metadata = {
  title: { absolute: reportCopy.vi.page.metaTitle },
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

/**
 * Mã báo cáo chỉ biết lúc có yêu cầu, nên trang này không có khung tĩnh dựng sẵn: các thành phần ở layout gốc đọc đường dẫn
 * (usePathname) sẽ chờ tới lúc đó. `instant = false` cho phép trang dựng theo từng yêu cầu (tài liệu Next: route-segment-config/instant).
 */
export const instant = false;

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return <ReportPage lang="vi" params={params} />;
}
