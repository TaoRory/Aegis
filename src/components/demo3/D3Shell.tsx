import type { ReactNode } from "react";

import { AegisMark } from "@/components/brand/AegisLogo";
import { legacyChrome, type D3Dict } from "@/content/demo3";
import type { Chrome } from "@/content/main/chrome";

import { D3Cursor } from "./fx/Cursor";
import { D3Header } from "./D3Header";
import { D3Link } from "./D3Link";
import { FooterStage } from "./FooterStage";
import { FooterWordmark } from "./FooterWordmark";

/**
 * Vỏ chung của mọi trang website chính: liên kết bỏ qua, header, nội dung, footer; `lang` đặt trên vỏ để chữ theo đúng ngôn ngữ.
 * Vỏ chỉ đọc một "khung" (Chrome) đã có sẵn địa chỉ:
 * - trang bản 2.0 truyền `chrome` (mainChrome ở content/main);
 * - trang cũ truyền `t`, vỏ tự dựng khung bằng legacyChrome (bỏ cùng các trang cũ khi bản 2.0 lên gốc).
 */
type ShellProps = { children: ReactNode } & ({ chrome: Chrome; t?: undefined } | { t: D3Dict; chrome?: undefined });

export function D3Shell({ t, chrome, children }: ShellProps) {
  const c = chrome ?? legacyChrome(t);
  return (
    <div lang={c.lang} className="contents" data-site={chrome ? "main" : undefined}>
      <a href="#d2-main" className="d2-skip">
        {c.labels.skip}
      </a>
      <D3Header chrome={c} />
      <D3Cursor labels={c.cursor} />
      <main id="d2-main" tabIndex={-1} className="outline-none">
        {children}
      </main>
      <D3Footer chrome={c} />
    </div>
  );
}

/** Chân trang: tấm tối; chữ ký chuyển động (logo Möbius tự lắp ráp cạnh tagline, chữ AEGIS trồi lên) do FooterStage điều khiển */
function D3Footer({ chrome }: { chrome: Chrome }) {
  return (
    <footer className="d2-footer">
      <FooterStage className="d2-footer-slab">
        <div className="d2-wrap">
          <div className="d2-footer-grid">
            <div className="d3-foot-brand">
              {/* `pieces`: bảy mảnh rời để lắp ráp; không JS thì các mảnh đứng sẵn đúng chỗ, trông như logo tĩnh */}
              <AegisMark pieces small className="d3-foot-mark" />
              <p className="d2-h3 max-w-[18rem]">{chrome.footer.tagline}</p>
            </div>
            {chrome.footer.columns.map((column) => (
              <div key={column.title}>
                <h3>{column.title}</h3>
                <ul>
                  {column.links.map((link) => (
                    <li key={link.href}>
                      <D3Link href={link.href}>{link.label}</D3Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <FooterWordmark className="d2-wordmark" title="Aegis" />
          <div className="d2-footer-base">
            <span>{chrome.footer.rights}</span>
            <span>BUILD / DEPLOY / SCALE</span>
          </div>
        </div>
      </FooterStage>
    </footer>
  );
}
