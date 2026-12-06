import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import { Cursor } from "@/components/motion/Cursor";
import { MotionProvider } from "@/components/motion/MotionProvider";
import { RouteCover } from "@/components/motion/RouteCover";
import { siteConfig } from "@/config/site";
import { fontVariables } from "@/styles/fonts";
import { themeMeta } from "@/styles/theme-meta";
import "@/styles/globals.css";

const title = `${siteConfig.name} — Giải pháp công nghệ & marketing cho doanh nghiệp`;

export const metadata: Metadata = {
  // Không đặt canonical ở đây: mọi trang con sẽ thừa hưởng và trỏ về trang chủ. Trang chính tự khai báo trong components/pages/metadata.ts.
  ...(siteConfig.url && { metadataBase: new URL(siteConfig.url) }),
  title: { default: title, template: `%s | ${siteConfig.name}` },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  openGraph: {
    type: "website",
    locale: siteConfig.locale,
    siteName: siteConfig.name,
    title,
    description: siteConfig.description,
  },
  twitter: {
    card: "summary_large_image",
    title,
    description: siteConfig.description,
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: themeMeta.light },
    { media: "(prefers-color-scheme: dark)", color: themeMeta.dark },
  ],
};

/**
 * Chạy trước khi trang được vẽ:
 * - data-quality="low" / data-cursor-pref="off" khi người dùng đã chọn trong "Cài đặt" (localStorage)
 * - data-js="on" luôn đặt khi có JS (form liên hệ từng bước chỉ ẩn các câu khác dưới cờ này)
 * - data-motion="on" khi người dùng không bật giảm chuyển động (CSS chỉ ẩn phần tử chờ animation dưới cờ này)
 * - data-intro="playing" chỉ ở /demo (Studio): intro là lối vào phòng 3D. Trang chủ (website chính, bản demo3) có intro riêng (D3Intro)
 * - lang: website chính tiếng Anh ở gốc; /vi và các khu tiếng Việt còn lại (demo1, thư viện mẫu, Factory, Studio) đặt lang="vi"
 * - data-space="on" ở /factory, /web/factory và bản /en của chúng (Factory): khóa cuộn cửa sổ ngay từ khung hình đầu, trước khi React chạy;
 *   bản xem trước 2.0 ở /demo4 là tiếng Việt, /demo4/en là tiếng Anh;
 *   mọi địa chỉ dưới /en đặt html[lang="en"] để trình đọc màn hình đọc đúng ngôn ngữ
 *   (không dùng regex trong chuỗi này: dấu gạch chéo ngược trong template literal bị mất)
 * - data-space-boot="playing" khi vào đúng trang tổng quan của Factory lần đầu trong phiên (và không giảm chuyển động): màn khởi động; link sâu thì không có
 */
const bootScript = `(function(){var d=document.documentElement;d.dataset.js='on';var p=location.pathname,parts=p.split('/').filter(Boolean),en=parts[0]==='en',rest=en?parts.slice(1):parts,fi=rest[0]==='web'?1:0,f=rest[fi]==='factory';if(f)d.dataset.space='on';var vi=!en&&(parts[0]==='vi'||parts[0]==='demo1'||parts[0]==='mau-giao-dien'||parts[0]==='factory'||parts[0]==='web'||parts[0]==='demo'||(parts[0]==='demo2'&&parts[1]==='vi')||(parts[0]==='demo4'&&parts[1]!=='en'));d.lang=vi?'vi':'en';try{var q=localStorage.getItem('aegis-quality');if(q==='low')d.dataset.quality='low';if(localStorage.getItem('aegis-cursor')==='off')d.dataset.cursorPref='off';}catch(e){}if(!f&&!(parts[0]==='mau-giao-dien'&&parts.length>1)){d.dataset.theme='light';try{if(localStorage.getItem('aegis-theme')==='dark')d.dataset.theme='dark';}catch(e){}var dk=d.dataset.theme==='dark';d.style.colorScheme=dk?'dark':'light';var ms=document.querySelectorAll('meta[name="theme-color"]');for(var i=0;i<ms.length;i++)ms[i].setAttribute('content',dk?'${themeMeta.dark}':'${themeMeta.light}');}try{if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;d.dataset.motion='on';if(f&&rest.length===fi+1&&!sessionStorage.getItem('aegis-factory-boot'))d.dataset.spaceBoot='playing';if(parts.length===1&&parts[0]==='demo')d.dataset.intro='playing';}catch(e){}})();`;

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" className={fontVariables} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
      </head>
      <body data-surface="dark">
        {/* Nút "Bỏ qua đến nội dung chính" nằm trong vỏ của từng khu vực (SiteShell, SpaceShell, DemoLayout) để đúng ngôn ngữ */}
        <MotionProvider />
        {children}
        <RouteCover />
        <Cursor />
      </body>
    </html>
  );
}
