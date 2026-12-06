"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type FocusEvent, type PointerEvent } from "react";
import { usePathname } from "next/navigation";

import { AegisMark } from "@/components/brand/AegisLogo";
import { D1Wordmark } from "@/components/demo1/D1Wordmark";
import { ArrowRight } from "@/components/demo1/icons";
import type { Chrome } from "@/content/main/chrome";
import { getLenis } from "@/lib/motion";

import { D3Btn } from "./D3Btn";
import { D3Link } from "./D3Link";

/** Viên chỉ mục trên thanh điều hướng: khoảng cách tới mép trái / phải của <nav> và mục nó đang nằm dưới */
type Pill = { l: number; r: number; path: string };
type PillState = Pill & { on: boolean; slide: boolean };
type MenuState = "closed" | "open" | "closing";

/**
 * Chỗ viên chỉ mục vừa đứng, dùng chung cho mọi header. Mỗi trang có header riêng (nó phụ thuộc ngôn ngữ), và Next giữ trang cũ
 * ở trạng thái ẩn rồi trả lại nguyên state khi quay về. Muốn viên TRƯỢT từ mục cũ sang mục mới khi đổi trang thì header vừa
 * hiện phải biết viên vừa đứng ở đâu, bất kể nó là header mới hay header cũ được hiện lại.
 */
let lastPill: Pill | null = null;

/** Cặp địa chỉ đổi ngôn ngữ của các trang cũ: tiếng Anh ở /x, tiếng Việt ở /vi/x (bỏ cùng các trang cũ khi bản 2.0 lên gốc) */
function legacyAlt(pathname: string): { en: string; vi: string } {
  let rest = pathname.replace(/^\/vi(?=\/|$)/, "");
  if (rest.startsWith("/blog/")) rest = "/blog";
  if (rest === "/") rest = "";
  return { en: rest || "/", vi: `/vi${rest}` };
}

/** Thời gian đóng menu điện thoại (khớp với animation d3-menu-out trong shell.css) */
const MENU_OUT_MS = 320;

/** Đóng bằng nút / Esc: có animation nếu trang đang bật chuyển động, không thì gỡ ngay */
const shutMenu = (state: MenuState): MenuState => (state === "open" && document.documentElement.dataset.motion === "on" ? "closing" : "closed");

/**
 * Header website chính: logo · các trang (mục có `sub` thì có danh sách thả xuống, mở bằng rê chuột hoặc Tab) · công tắc EN/VI · một nút lời mời.
 * Mọi chữ và địa chỉ lấy từ `chrome` (xem content/main/chrome.ts); header không tự ghép địa chỉ theo ngôn ngữ.
 *
 * Chuyển động (mọi thứ dưới đây chỉ là lớp thêm; không JS thì header vẫn đủ: trang đang xem tô nền tối bằng CSS của /demo2):
 * - Viên chỉ mục: một viên tối nằm dưới mục đang xem; rê chuột sang mục khác thì viên trượt theo, rời ra thì trượt về.
 *   Đổi trang: viên trượt từ mục cũ sang mục mới (xem `lastPill`). Viên là một bản sao tối của cả thanh, chỉ lộ ra qua một cửa sổ clip-path:
 *   chữ đảo màu đúng tới đâu viên trượt tới đó, còn chữ thật bên dưới luôn đủ tương phản. Chỉ animate clip-path.
 * - Danh sách Dịch vụ: mở bằng clip-path từ trên xuống, bốn dòng so le (CSS).
 * - Điện thoại: menu là một tấm phủ kín màn hình dưới header, mở từ trên xuống, các dòng trồi lên so le; trang phía sau không cuộn;
 *   Esc đóng và trả focus về nút Menu; Tab xoay vòng trong header.
 */
export function D3Header({ chrome }: { chrome: Chrome }) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState<MenuState>("closed");
  const [hot, setHot] = useState<string | null>(null);
  const [pill, setPill] = useState<PillState | null>(null);
  const headerRef = useRef<HTMLElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const open = menu === "open";

  // Mục đang xem: mục có địa chỉ trùng hoặc là cha của đường dẫn hiện tại
  const current = chrome.nav.find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))?.key ?? null;
  // Cặp địa chỉ để đổi ngôn ngữ. Trang bản 2.0 khai báo sẵn; trang cũ suy từ đường dẫn (/x ↔ /vi/x),
  // riêng bài blog có slug theo ngôn ngữ nên đổi ngôn ngữ thì về danh sách bài.
  const alt = chrome.alt ?? legacyAlt(pathname);
  const target = hot ?? current;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Header vừa được gắn, hoặc vừa được hiện lại sau khi nằm ẩn: bỏ trạng thái rê chuột cũ và đặt viên về chỗ nó vừa đứng ở trang trước
  // (không chuyển động, trước khi trình duyệt vẽ). Hiệu ứng bên dưới sẽ cho nó trượt từ đó tới mục của trang này.
  useLayoutEffect(() => {
    const start = lastPill;
    const restore = () => {
      setHot(null);
      setPill((prev) => (start ? { ...start, on: true, slide: false } : prev && { ...prev, on: false, slide: false }));
    };
    restore();
  }, []);

  // Đặt viên chỉ mục dưới mục đích (mục đang rê, nếu không thì trang đang xem). Đo lại khi thanh đổi kích thước (font tải xong, đổi cỡ cửa sổ).
  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const place = (slide: boolean) => {
      const link = target ? nav.querySelector<HTMLElement>(`a[data-path="${target}"]`) : null;
      const box = nav.getBoundingClientRect();
      // Không có mục đích (trang chủ, không rê chuột) hoặc thanh đang ẩn (điện thoại): viên tắt, giữ nguyên chỗ để lần sau trượt tiếp từ đó
      if (!link || !target || box.width === 0) {
        if (box.width > 0) lastPill = null;
        setPill((prev) => (prev && prev.on ? { ...prev, on: false, slide } : prev));
        return;
      }
      const rect = link.getBoundingClientRect();
      const next: Pill = { l: Math.round(rect.left - box.left), r: Math.round(box.right - rect.right), path: target };
      lastPill = next;
      setPill((prev) => {
        if (prev && prev.on && prev.l === next.l && prev.r === next.r && prev.path === next.path) return prev;
        // Lần hiện đầu tiên sau khi tải trang: đứng sẵn dưới mục đang xem, không trượt từ đâu tới
        return { ...next, on: true, slide: slide && (prev !== null || hot !== null) };
      });
    };
    // Chờ một khung hình: viên phải được vẽ ở chỗ cũ trước thì CSS mới có điểm đầu để trượt
    const frame = requestAnimationFrame(() => place(true));
    const observer = new ResizeObserver(() => place(false));
    observer.observe(nav);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [target, hot]);

  // Menu điện thoại đang mở: khoá cuộn trang phía sau, Esc để đóng, Tab xoay vòng trong header
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    root.dataset.d3Menu = "open";
    getLenis()?.stop();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenu(shutMenu);
        toggleRef.current?.focus();
        return;
      }
      if (event.key !== "Tab" || !headerRef.current) return;
      const stops = [...headerRef.current.querySelectorAll<HTMLElement>("a[href], button")].filter((el) => el.getClientRects().length > 0);
      const first = stops[0];
      const last = stops[stops.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      delete root.dataset.d3Menu;
      getLenis()?.start();
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Đóng có chuyển động: giữ tấm menu thêm một nhịp cho animation đóng rồi mới gỡ khỏi DOM
  useEffect(() => {
    if (menu !== "closing") return;
    const timer = window.setTimeout(() => setMenu("closed"), MENU_OUT_MS);
    return () => window.clearTimeout(timer);
  }, [menu]);

  /** Bấm một liên kết: đóng menu ngay và thôi "đang rê chuột"; phần chuyển trang lo phần còn lại */
  const leave = () => {
    setMenu("closed");
    setHot(null);
  };

  const onItemEnter = (path: string) => (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType === "mouse") setHot(path);
  };
  const onItemFocus = (path: string) => (event: FocusEvent<HTMLElement>) => {
    if (event.target.matches(":focus-visible")) setHot(path);
  };
  const onNavBlur = (event: FocusEvent<HTMLElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setHot(null);
  };

  const lang = (
    <div className="d2-lang" role="group" aria-label={chrome.labels.lang}>
      <D3Link href={alt.en} hrefLang="en" aria-current={chrome.lang === "en" ? "true" : undefined} onClick={leave}>
        EN
      </D3Link>
      <D3Link href={alt.vi} hrefLang="vi" aria-current={chrome.lang === "vi" ? "true" : undefined} onClick={leave}>
        VI
      </D3Link>
    </div>
  );

  return (
    <header ref={headerRef} className="d2-top" data-scrolled={scrolled} data-open={menu !== "closed"}>
      <div className="d2-wrap d2-top-row">
        <D3Link href={chrome.home} aria-label={chrome.labels.home} className="d2-logo" onClick={leave}>
          <AegisMark small className="h-7 w-auto" />
          <D1Wordmark className="h-[0.8rem] w-auto" />
        </D3Link>
        <nav ref={navRef} aria-label={chrome.labels.nav} className="d2-nav" data-ind={pill ? "on" : undefined} onPointerLeave={() => setHot(null)} onBlur={onNavBlur}>
          {pill && (
            <span
              aria-hidden
              className="d3-nav-pill"
              data-on={pill.on}
              data-slide={pill.slide}
              style={{ "--pl": `${pill.l}px`, "--pr": `${pill.r}px` } as CSSProperties}
            >
              {chrome.nav.map((item) => (
                <span key={item.key}>{item.label}</span>
              ))}
            </span>
          )}
          <ul>
            {chrome.nav.map((item) => (
              <li
                key={item.key}
                className={item.sub ? "d2-has-sub" : undefined}
                onPointerEnter={onItemEnter(item.key)}
                onFocus={onItemFocus(item.key)}
              >
                <D3Link
                  href={item.href}
                  aria-current={current === item.key ? "page" : undefined}
                  data-path={item.key}
                  data-lit={pill?.on && pill.path === item.key ? "true" : undefined}
                  onClick={leave}
                >
                  {item.label}
                </D3Link>
                {item.sub && (
                  <ul className="d2-sub">
                    {item.sub.map((entry, index) => (
                      <li key={entry.href} style={{ "--i": index } as CSSProperties}>
                        <D3Link href={entry.href} onClick={leave}>
                          <span>{entry.label}</span>
                          {entry.line && <span>{entry.line}</span>}
                        </D3Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </nav>
        <div className="d2-top-actions">
          {lang}
          <D3Btn href={chrome.cta.href} arrow={false} onClick={leave}>
            {chrome.cta.label}
          </D3Btn>
          <button
            ref={toggleRef}
            type="button"
            className="d2-menu-toggle"
            aria-expanded={open}
            aria-controls="d2-menu"
            onClick={() => setMenu(open ? shutMenu : "open")}
          >
            {open ? chrome.labels.close : chrome.labels.menu}
          </button>
        </div>
      </div>
      {menu !== "closed" && (
        <div id="d2-menu" className="d2-menu" data-state={menu} data-lenis-prevent="">
          <div className="d2-wrap">
            <nav aria-label={chrome.labels.nav}>
              {chrome.nav.map((item, index) => (
                <div key={item.key} className="d3-menu-item" style={{ "--i": index } as CSSProperties}>
                  <D3Link href={item.href} className="d2-menu-link" aria-current={current === item.key ? "page" : undefined} onClick={leave}>
                    {item.label}
                    <ArrowRight className="size-5" />
                  </D3Link>
                  {item.sub && (
                    <ul className="d2-menu-sub">
                      {item.sub.map((entry) => (
                        <li key={entry.href}>
                          <D3Link href={entry.href} onClick={leave}>
                            {entry.label}
                          </D3Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </nav>
            <div className="d3-menu-item" style={{ "--i": chrome.nav.length } as CSSProperties}>
              {lang}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
