import type { CSSProperties } from "react";

import type { ToolUi } from "@/content/main/tools/hub";
import type { SeoCopy } from "@/content/main/tools/seo";
import { fill } from "@/lib/fill";
import { SEO_VERSION, type SeoFinding, type SeoSummary } from "@/lib/tools/seo/score";

/**
 * Phần kết quả của "Kiểm tra website", dùng ở trang công cụ và ở trang báo cáo gửi qua email.
 * Ba việc ưu tiên hiện trước, phần còn lại gập lại. Trang đạt hết thì nói là đạt; trang không đọc được thì nêu nguyên nhân, không chấm 0.
 */
const TOP = 3;

export function SeoResult({ headingId, lang, summary, copy, ui, utc }: { headingId: string; lang: "vi" | "en"; summary: SeoSummary; copy: SeoCopy; ui: ToolUi; /** Dựng trên máy chủ (trang báo cáo): ghi giờ theo UTC kèm tên múi giờ */ utc?: boolean }) {
  const r = copy.result;
  const readable = summary.status !== "unreadable";
  const reason = summary.reason ? (r.reasons[summary.reason] ?? r.reasonFallback) : null;
  const when = new Date(summary.checkedAt);
  const checkedAt = Number.isNaN(when.getTime()) ? null : new Intl.DateTimeFormat(lang === "vi" ? "vi-VN" : "en-GB", utc ? { dateStyle: "medium", timeStyle: "long", timeZone: "UTC" } : { dateStyle: "medium", timeStyle: "short" }).format(when);
  const shown = summary.page.finalUrl || summary.page.url;
  const top = summary.findings.slice(0, TOP);
  const rest = summary.findings.slice(TOP);

  return (
    <>
      <header className="d3-tool-result-head">
        <h2 id={headingId} className="d2-h3">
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
