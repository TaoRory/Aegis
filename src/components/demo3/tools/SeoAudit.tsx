"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type FormEvent } from "react";

import type { ToolUi } from "@/content/main/tools/hub";
import type { SeoCopy } from "@/content/main/tools/seo";
import { track } from "@/lib/analytics";
import { fill } from "@/lib/fill";
import type { ToolCheckResponse } from "@/lib/tools/check";
import { SEO_VERSION, type SeoFinding, type SeoSummary } from "@/lib/tools/seo/score";
import { normalizeTargetUrl } from "@/lib/tools/seo/url";

import { BookingRequest, type BookingCopy } from "./BookingRequest";
import { printResult } from "./print";

/**
 * Công cụ "Kiểm tra website": khách nhập địa chỉ một trang, máy chủ gọi công cụ SEO của Aegis (POST /api/tools/check) và trả bản tóm tắt.
 * Trạng thái: chưa nhập → đang kiểm → xong (đủ / một phần / không đọc được trang) hoặc lỗi kèm nút thử lại.
 * Xem kết quả không cần để lại thông tin. Sau kết quả: in hoặc lưu PDF, gửi yêu cầu đặt lịch, hoặc kiểm tra trang khác.
 * Không dựng kết quả thay khi công cụ lỗi; trang đạt hết thì nói là đạt, không gợi lỗi cho có.
 */
type State = { kind: "idle" } | { kind: "checking" } | { kind: "done"; summary: SeoSummary } | { kind: "error"; code: keyof SeoCopy["errors"] };

const TOP = 3;

export function SeoAudit({ lang, copy, ui, booking, isConfigured }: { lang: "vi" | "en"; copy: SeoCopy; ui: ToolUi; booking: BookingCopy; isConfigured: boolean }) {
  const uid = useId();
  const [url, setUrl] = useState("");
  const [state, setState] = useState<State>({ kind: "idle" });
  const [showBooking, setShowBooking] = useState(false);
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
    setShowBooking(false);
    track("tool_started", "seo");
    try {
      const response = await fetch("/api/tools/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tool: "seo", url: target.url }),
      });
      const result = (await response.json().catch(() => null)) as ToolCheckResponse | null;
      if (result?.ok) {
        setState({ kind: "done", summary: result.summary });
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
    setShowBooking(false);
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
          <Result uid={uid} lang={lang} summary={state.summary} copy={copy} ui={ui} />
          <div className="d3-tool-actions" data-tool-noprint="">
            <button type="button" className="d2-btn d3-btn d2-btn-primary" onClick={() => setShowBooking(true)} aria-expanded={showBooking}>
              {ui.actions.book}
            </button>
            <button type="button" className="d2-btn d3-btn d2-btn-line" onClick={() => printResult(resultRef.current)}>
              {ui.actions.print}
            </button>
            <button type="button" className="d2-btn d3-btn d2-btn-line" onClick={restart}>
              {ui.actions.restart}
            </button>
          </div>
          {showBooking && (
            <div data-tool-noprint="">
              <BookingRequest
                lang={lang}
                tool="seo"
                copy={booking}
                isConfigured={isConfigured}
                payload={() => ({
                  seo: {
                    url: state.summary.page.finalUrl || state.summary.page.url,
                    score: state.summary.score,
                    coverage: state.summary.coverage,
                    findings: state.summary.findings.slice(0, 8).map((finding) => finding.id),
                  },
                })}
              />
            </div>
          )}
        </section>
      )}
    </div>
  );
}

function Result({ uid, lang, summary, copy, ui }: { uid: string; lang: "vi" | "en"; summary: SeoSummary; copy: SeoCopy; ui: ToolUi }) {
  const r = copy.result;
  const readable = summary.status !== "unreadable";
  const reason = summary.reason ? (r.reasons[summary.reason] ?? r.reasonFallback) : null;
  const when = new Date(summary.checkedAt);
  const checkedAt = Number.isNaN(when.getTime()) ? null : new Intl.DateTimeFormat(lang === "vi" ? "vi-VN" : "en-GB", { dateStyle: "medium", timeStyle: "short" }).format(when);
  const shown = summary.page.finalUrl || summary.page.url;
  const top = summary.findings.slice(0, TOP);
  const rest = summary.findings.slice(TOP);

  return (
    <>
      <header className="d3-tool-result-head">
        <h2 id={`${uid}-result`} className="d2-h3">
          {ui.resultTitle}
        </h2>
        <dl className="d3-tool-meta">
          <div>
            <dt>{r.page}</dt>
            <dd className="d3-tool-url">{summary.page.url || shown}</dd>
          </div>
          {summary.page.url && shown !== summary.page.url && (
            <div>
              <dt>{r.redirected}</dt>
              <dd className="d3-tool-url">{shown}</dd>
            </div>
          )}
        </dl>
        {checkedAt && <p className="d3-tool-hint">{fill(r.checkedAt, { d: checkedAt })}</p>}
      </header>

      {!readable && (
        <p className="d3-tool-notice">
          <strong>{r.unreadable}</strong>
          <span>{reason ?? r.reasonFallback}</span>
        </p>
      )}
      {summary.status === "partial" && (
        <p className="d3-tool-notice">
          <strong>{r.partial}</strong>
          {reason && <span>{reason}</span>}
        </p>
      )}

      {readable && (
        <div className="d3-tool-figures">
          <div className="d3-tool-figure">
            <p className="d3-tool-figure-label">{ui.score}</p>
            {summary.score !== null ? (
              <p className="d3-tool-score">
                <strong>{summary.score}</strong>
                <span>/100</span>
              </p>
            ) : (
              <p className="d2-lead">{ui.noScore}</p>
            )}
            <p className="d3-tool-hint">{fill(ui.coverageNote, { n: Math.round(summary.coverage * 100) })}</p>
          </div>
          <div className="d3-tool-figure">
            <p className="d3-tool-figure-label">{r.groupsTitle}</p>
            <dl className="d3-tool-groups">
              {summary.groups.map((group) => (
                <div key={group.id}>
                  <dt>{copy.groups[group.id]}</dt>
                  <dd>
                    <span className="d3-tool-group-score">{group.score === null ? r.notMeasured : group.score}</span>
                    <span className="d3-tool-bar" style={{ "--v": group.score ?? 0 } as CSSProperties} aria-hidden />
                    <span className="d3-tool-hint">{fill(r.measured, { m: group.measured, t: group.total })}</span>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      )}

      {top.length > 0 ? (
        <div className="d3-tool-block">
          <h3 className="d3-tool-block-title">{r.topTitle}</h3>
          <ol className="d3-tool-findings">
            {top.map((finding, index) => (
              <Finding key={finding.id} finding={finding} copy={copy} no={index + 1} />
            ))}
          </ol>
        </div>
      ) : (
        readable && (
          <div className="d3-tool-block">
            <h3 className="d3-tool-block-title">{r.clean}</h3>
            <p className="d2-lead">{r.cleanNext}</p>
          </div>
        )
      )}

      {rest.length > 0 && (
        <details className="d3-tool-more">
          <summary>
            {r.restTitle} ({rest.length})
          </summary>
          <ol className="d3-tool-findings">
            {rest.map((finding, index) => (
              <Finding key={finding.id} finding={finding} copy={copy} no={TOP + index + 1} />
            ))}
          </ol>
        </details>
      )}

      {readable && (
        <p className="d3-tool-hint">
          {fill(r.passed, { n: summary.passed })}
          {summary.links.internalTotal > 0 && ` ${fill(r.links, { s: summary.links.sampled, t: summary.links.internalTotal })}`}
        </p>
      )}

      {summary.unmeasured.length > 0 && (
        <details className="d3-tool-more">
          <summary>
            {r.unmeasuredTitle} ({summary.unmeasured.length})
          </summary>
          <ul className="d3-tool-plain">
            {summary.unmeasured.map((id) => (
              <li key={id}>{copy.checks[id].name}</li>
            ))}
          </ul>
        </details>
      )}

      <details className="d3-tool-more">
        <summary>{ui.criteria}</summary>
        <ul className="d3-tool-plain">
          {copy.criteria.map((line) => (
            <li key={line}>{line}</li>
          ))}
          <li>{fill(ui.version, { v: SEO_VERSION })}</li>
        </ul>
      </details>

      <p className="d3-tool-scope">{r.scope}</p>
    </>
  );
}

function Finding({ finding, copy, no }: { finding: SeoFinding; copy: SeoCopy; no: number }) {
  const text = copy.checks[finding.id];
  const r = copy.result;
  return (
    <li className="d3-tool-finding" data-level={finding.level}>
      <span className="d3-tool-finding-no" aria-hidden>
        {String(no).padStart(2, "0")}
      </span>
      <div>
        <p className="d3-tool-tags">
          <span>{copy.levels[finding.level]}</span>
          <span>{copy.groups[finding.group]}</span>
          <span>{finding.selfFix ? r.selfFix : r.needsDev}</span>
        </p>
        <h4 className="d3-tool-finding-name">{text.name}</h4>
        <dl className="d3-tool-finding-body">
          <div>
            <dt>{r.why}</dt>
            <dd>{text.why}</dd>
          </div>
          <div>
            <dt>{r.fix}</dt>
            <dd>{text.fix}</dd>
          </div>
          {finding.evidence.length > 0 && (
            <div>
              <dt>{r.evidence}</dt>
              <dd>
                <ul className="d3-tool-evidence">
                  {finding.evidence.map((item) => {
                    const label = copy.evidence[item.key] ?? item.key;
                    return (
                      <li key={item.key}>
                        {Array.isArray(item.value) ? (
                          <>
                            {label}:
                            <ul>
                              {item.value.map((value, index) => (
                                <li key={`${index}-${value}`}>{value}</li>
                              ))}
                            </ul>
                          </>
                        ) : item.value ? (
                          `${label}: ${item.value}`
                        ) : (
                          label
                        )}
                      </li>
                    );
                  })}
                </ul>
              </dd>
            </div>
          )}
        </dl>
      </div>
    </li>
  );
}
