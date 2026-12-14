"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";

import type { ToolUi } from "@/content/main/tools/hub";
import type { SeoCopy } from "@/content/main/tools/seo";
import { track } from "@/lib/analytics";
import { fill } from "@/lib/fill";
import type { ToolCheckResponse } from "@/lib/tools/check";
import type { SeoDeepId, SeoSummary } from "@/lib/tools/seo/score";
import { normalizeTargetUrl } from "@/lib/tools/seo/url";

import { BookingRequest, type BookingCopy } from "./BookingRequest";
import { printResult } from "./print";
import { ResultActions } from "./ResultActions";
import { SeoResult } from "./SeoResult";

/**
 * Công cụ "Kiểm tra website": khách nhập địa chỉ một trang, máy chủ gọi công cụ SEO của Aegis (POST /api/tools/check) và trả bản tóm tắt.
 * Trạng thái: chưa nhập → đang kiểm → xong (đủ / một phần / không đọc được trang) hoặc lỗi kèm nút thử lại.
 * Xem kết quả không cần để lại thông tin. Sau kết quả: in hoặc lưu PDF, gửi yêu cầu đặt lịch, hoặc kiểm tra trang khác.
 * Không dựng kết quả thay khi công cụ lỗi; trang đạt hết thì nói là đạt, không gợi lỗi cho có.
 * Khối "phân tích chuyên sâu": khách chọn một mục thì form đặt lịch mở ngay dưới khối, yêu cầu ghi kèm mục đã chọn.
 */
type State = { kind: "idle" } | { kind: "checking" } | { kind: "done"; summary: SeoSummary; sig: string | null } | { kind: "error"; code: keyof SeoCopy["errors"] };

export function SeoAudit({ lang, copy, ui, booking, isConfigured, reportEnabled }: { lang: "vi" | "en"; copy: SeoCopy; ui: ToolUi; booking: BookingCopy; isConfigured: boolean; reportEnabled: boolean }) {
  const uid = useId();
  const [url, setUrl] = useState("");
  const [state, setState] = useState<State>({ kind: "idle" });
  const [deep, setDeep] = useState<SeoDeepId | null>(null);
  const resultRef = useRef<HTMLElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (state.kind === "done") resultRef.current?.focus();
  }, [state.kind]);

  const checking = state.kind === "checking";

  const run = async (event: FormEvent) => {
    event.preventDefault();
    if (checking) return;
    const target = normalizeTargetUrl(url);
    if (!target.ok) {
      setState({ kind: "error", code: "INVALID_URL" });
      return;
    }
    setState({ kind: "checking" });
    setDeep(null);
    track("tool_started", "seo");
    try {
      const response = await fetch("/api/tools/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tool: "seo", url: target.url }),
      });
      const result = (await response.json().catch(() => null)) as ToolCheckResponse | null;
      if (result?.ok) {
        setState({ kind: "done", summary: result.summary, sig: result.sig ?? null });
        track("report_ready", "seo");
        return;
      }
      setState({ kind: "error", code: result && !result.ok ? result.code : "UPSTREAM" });
    } catch {
      setState({ kind: "error", code: "NETWORK" });
    }
  };

  const restart = () => {
    setState({ kind: "idle" });
    setDeep(null);
    setUrl("");
    inputRef.current?.focus();
  };

  return (
    <div className="d3-tool">
      <form className="d3-tool-run" onSubmit={run} noValidate data-tool-noprint="">
        <label htmlFor={`${uid}-url`} className="d3-tool-run-label">
          {copy.form.label}
        </label>
        <div className="d3-tool-run-row">
          <input
            ref={inputRef}
            id={`${uid}-url`}
            name="url"
            type="url"
            inputMode="url"
            autoComplete="url"
            autoCapitalize="none"
            spellCheck={false}
            placeholder={copy.form.placeholder}
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            aria-describedby={`${uid}-hint`}
            aria-invalid={state.kind === "error" && state.code === "INVALID_URL" ? true : undefined}
            className="d3-tool-input"
          />
          <button type="submit" className="d2-btn d3-btn d2-btn-primary" disabled={checking}>
            {checking ? copy.form.checking : copy.form.submit}
          </button>
        </div>
        <p id={`${uid}-hint`} className="d3-tool-hint">
          {copy.form.hint}
        </p>
        <div aria-live="polite">
          {checking && <p className="d3-tool-notice">{copy.form.checkingNote}</p>}
          {state.kind === "error" && (
            <p className="d3-tool-notice" role="alert">
              {copy.errors[state.code] ?? copy.errors.UPSTREAM}
            </p>
          )}
        </div>
      </form>

      {state.kind === "done" && (
        <section ref={resultRef} tabIndex={-1} className="d3-tool-result outline-none" aria-labelledby={`${uid}-result`}>
          <SeoResult
            headingId={`${uid}-result`}
            lang={lang}
            summary={state.summary}
            copy={copy}
            ui={ui}
            deepAction={(id) => (
              <button type="button" className="d2-btn d3-btn d2-btn-line" onClick={() => setDeep(id)} aria-expanded={deep === id} data-tool-noprint="" data-seo-deep-action={id}>
                {copy.deep.cta}
              </button>
            )}
            deepSlot={
              deep && (
                <div data-tool-noprint="">
                  <BookingRequest
                    key={deep}
                    lang={lang}
                    tool="seo"
                    copy={{ ...booking, title: fill(copy.deep.bookingTitle, { t: copy.deep.items[deep].title }) }}
                    isConfigured={isConfigured}
                    payload={() => ({ seo: { ...seoPayload(state.summary), focus: [deep] } })}
                  />
                </div>
              )
            }
          />
          <ResultActions
            lang={lang}
            tool="seo"
            ui={ui}
            booking={booking}
            isConfigured={isConfigured}
            payload={() => ({ seo: seoPayload(state.summary) })}
            // Bản tóm tắt kèm chữ ký của máy chủ: máy chủ chỉ lưu đúng kết quả nó đã trả ra
            report={reportEnabled && state.sig ? () => ({ seo: { summary: state.summary, sig: state.sig } }) : null}
            onPrint={() => printResult(resultRef.current)}
            extra={[{ id: "restart", label: ui.actions.restart, onClick: restart }]}
          />
        </section>
      )}
    </div>
  );
}

/** Phần tóm tắt gửi kèm yêu cầu đặt lịch (xem BookingSeo ở src/lib/tools/booking.ts) */
function seoPayload(summary: SeoSummary) {
  return {
    url: summary.page.finalUrl || summary.page.url,
    score: summary.score,
    coverage: summary.coverage,
    findings: summary.findings.slice(0, 8).map((finding) => finding.id),
  };
}
