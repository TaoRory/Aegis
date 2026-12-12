import Script from "next/script";

import { SITE_PREVIEW } from "@/content/main/routes";

/**
 * Mã đo lường GA4 của website chính. Chỉ nạp khi có NEXT_PUBLIC_GA_ID đúng dạng "G-…" và website không ở chế độ xem trước;
 * thiếu thì không nạp gì và `track()` (src/lib/analytics.ts) không làm gì.
 * Nạp sau khi trang đã tương tác được (afterInteractive) để không chặn lần vẽ đầu.
 */
const GA_ID = process.env.NEXT_PUBLIC_GA_ID ?? "";

export const isAnalyticsOn = /^G-[A-Z0-9]{4,20}$/.test(GA_ID) && !SITE_PREVIEW;

export function Analytics() {
  if (!isAnalyticsOn) return null;
  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
      <Script id="aegis-ga" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${GA_ID}');`}
      </Script>
    </>
  );
}
