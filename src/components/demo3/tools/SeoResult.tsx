import type { CSSProperties, ReactNode } from "react";

import type { ToolUi } from "@/content/main/tools/hub";
import type { SeoCopy } from "@/content/main/tools/seo";
import { fill } from "@/lib/fill";
import { SEO_DEEP_IDS, SEO_GROUP_IDS, SEO_VERSION, type SeoCheckRow, type SeoDeepId, type SeoFinding, type SeoGroupId, type SeoSummary } from "@/lib/tools/seo/score";
import type { SeoPsi } from "@/lib/tools/seo/types";

/**
 * Phần kết quả của "Kiểm tra website", dùng ở trang công cụ và ở trang báo cáo gửi qua email.
 * Thứ tự: tổng quan (vòng điểm + bảy nhóm) → tốc độ (PageSpeed) → việc nên làm trước → chi tiết mọi hạng mục → phân tích chuyên sâu.
 * Trang đạt hết thì nói là đạt; trang không đọc được thì nêu nguyên nhân, không chấm 0.
 * Khối "phân tích chuyên sâu" chỉ nêu việc Aegis đo được trong bản quét đầy đủ, không vẽ số liệu giả; nút do nơi dùng truyền vào (`deepAction`).
 */
const TOP = 3;
/** Nhóm mà bản một trang gần như không đo được: khi chưa có điểm thì dẫn xuống khối phân tích chuyên sâu */
const LOCKED_GROUPS: Partial<Record<SeoGroupId, SeoDeepId>> = { authority: "authority", measurement: "measurement" };

type Rating = "good" | "needs" | "poor";
/** Ngưỡng Google công bố cho Core Web Vitals và điểm Lighthouse */
const rate = {
  perf: (v: number): Rating => (v >= 90 ? "good" : v >= 50 ? "needs" : "poor"),
  lcp: (v: number): Rating => (v <= 2500 ? "good" : v <= 4000 ? "needs" : "poor"),
  inp: (v: number): Rating => (v <= 200 ? "good" : v <= 500 ? "needs" : "poor"),
  cls: (v: number): Rating => (v <= 0.1 ? "good" : v <= 0.25 ? "needs" : "poor"),
};

export function SeoResult({
  headingId,
  lang,
  summary,
  copy,
  ui,
  utc,
  deepAction,
  deepSlot,
}: {
  headingId: string;
  lang: "vi" | "en";
  summary: SeoSummary;
  copy: SeoCopy;
  ui: ToolUi;
  /** Dựng trên máy chủ (trang báo cáo): ghi giờ theo UTC kèm tên múi giờ */
  utc?: boolean;
  /** Nút hoặc liên kết của từng khối phân tích chuyên sâu */
  deepAction: (id: SeoDeepId) => ReactNode;
  /** Nội dung hiện ngay dưới khối phân tích chuyên sâu (form đặt lịch khi khách chọn một mục) */
  deepSlot?: ReactNode;
}) {
  const r = copy.result;
  const readable = summary.status !== "unreadable";
  const reason = summary.reason ? (r.reasons[summary.reason] ?? r.reasonFallback) : null;
  const when = new Date(summary.checkedAt);
  const checkedAt = Number.isNaN(when.getTime()) ? null : new Intl.DateTimeFormat(lang === "vi" ? "vi-VN" : "en-GB", utc ? { dateStyle: "medium", timeStyle: "long", timeZone: "UTC" } : { dateStyle: "medium", timeStyle: "short" }).format(when);
  const shown = summary.page.finalUrl || summary.page.url;
  const top = summary.findings.slice(0, TOP);
  const findingOf = new Map(summary.findings.map((finding) => [finding.id, finding]));
  const deepId = `${headingId}-deep`;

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
        <div className="d3-tool-block">
          <h3 className="d3-tool-block-title">{r.overviewTitle}</h3>
          <div className="d3-seo-overview">
            <div className="d3-seo-score">
              {summary.score !== null && summary.band ? (
                <div className="d3-seo-ring" data-band={summary.band}>
                  <svg viewBox="0 0 120 120" aria-hidden>
                    <circle className="d3-seo-ring-track" cx="60" cy="60" r="52" pathLength={100} />
                    <circle className="d3-seo-ring-value" cx="60" cy="60" r="52" pathLength={100} style={{ "--v": summary.score } as CSSProperties} />
                  </svg>
                  <p className="d3-seo-ring-label">
                    <strong>{summary.score}</strong>
                    <span>/100</span>
                  </p>
                </div>
              ) : (
                <p className="d2-lead">{ui.noScore}</p>
              )}
              {summary.band && (
                <p className="d3-seo-band" data-band={summary.band}>
                  {r.bands[summary.band]}
                </p>
              )}
              <p className="d3-tool-hint">{fill(r.counts, { e: summary.counts.error, w: summary.counts.warning, n: summary.counts.notice })}</p>
              <p className="d3-tool-hint">{fill(ui.coverageNote, { n: Math.round(summary.coverage * 100) })}</p>
              <p className="d3-tool-hint">{r.scoredBy[summary.scoredBy]}</p>
            </div>
            <dl className="d3-tool-groups">
              {summary.groups.map((group) => {
                const locked = group.score === null ? LOCKED_GROUPS[group.id] : undefined;
                return (
                  <div key={group.id} data-seo-group={group.id}>
                    <dt>
                      {copy.groups[group.id]} <span className="d3-seo-weight">{group.weight}%</span>
                    </dt>
                    <dd>
                      <span className="d3-tool-group-score">{group.score === null ? r.notMeasured : group.score}</span>
                      <span className="d3-tool-bar" style={{ "--v": group.score ?? 0 } as CSSProperties} aria-hidden />
                      {locked ? (
                        <a className="d3-seo-locked" href={`#${deepId}`}>
                          {r.groupLocked}
                        </a>
                      ) : (
                        <span className="d3-tool-hint">{fill(r.measured, { m: group.measured, t: group.total })}</span>
                      )}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </div>
        </div>
      )}

      {readable && summary.psi && (summary.psi.mobile || summary.psi.desktop) && (
        <div className="d3-tool-block" data-seo-speed="">
          <h3 className="d3-tool-block-title">{r.speed.title}</h3>
          <p className="d3-tool-hint">{r.speed.lead}</p>
          <div className="d3-seo-speed">
            <Speed label={r.speed.mobile} psi={summary.psi.mobile} copy={copy} lang={lang} />
            <Speed label={r.speed.desktop} psi={summary.psi.desktop} copy={copy} lang={lang} />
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

      {summary.checklist.length > 0 && (
        <div className="d3-tool-block" data-seo-checklist="">
          <h3 className="d3-tool-block-title">{r.checklistTitle}</h3>
          <p className="d3-tool-hint">{r.checklistLead}</p>
          {SEO_GROUP_IDS.map((group) => {
            const rows = summary.checklist.filter((row) => row.group === group);
            if (!rows.length) return null;
            return (
              <section key={group} className="d3-seo-checks">
                <h4 className="d3-seo-checks-title">{copy.groups[group]}</h4>
                <ul>
                  {rows.map((row) => (
                    <CheckRow key={row.id} row={row} finding={findingOf.get(row.id)} copy={copy} />
                  ))}
                </ul>
              </section>
            );
          })}
          {readable && summary.links.internalTotal > 0 && <p className="d3-tool-hint">{fill(r.links, { s: summary.links.sampled, t: summary.links.internalTotal })}</p>}
        </div>
      )}

      <div className="d3-tool-block" id={deepId} data-seo-deep="">
        <h3 className="d3-tool-block-title">{copy.deep.title}</h3>
        <p className="d2-lead">{copy.deep.lead}</p>
        <ul className="d3-seo-deep">
          {SEO_DEEP_IDS.map((id) => {
            const item = copy.deep.items[id];
            return (
              <li key={id} data-seo-deep-item={id}>
                <div>
                  <h4 className="d3-seo-deep-title">
                    <span className="d3-seo-lock" aria-hidden />
                    {item.title}
                  </h4>
                  <p>{item.body}</p>
                  <p className="d3-tool-hint">{copy.deep.covers}</p>
                  <ul className="d3-tool-plain">
                    {item.covers.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </div>
                <div className="d3-seo-deep-action">{deepAction(id)}</div>
              </li>
            );
          })}
        </ul>
        {deepSlot}
      </div>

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

function Speed({ label, psi, copy, lang }: { label: string; psi: SeoPsi | null; copy: SeoCopy; lang: "vi" | "en" }) {
  const s = copy.result.speed;
  const number = (value: number, digits = 0) => new Intl.NumberFormat(lang === "vi" ? "vi-VN" : "en-GB", { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value);
  const metrics: { key: string; name: string; value: string; rating: Rating }[] = [];
  if (psi?.lcpMs != null) metrics.push({ key: "lcp", name: s.lcp, value: fill(s.seconds, { s: number(psi.lcpMs / 1000, 1) }), rating: rate.lcp(psi.lcpMs) });
  if (psi?.inpMs != null) metrics.push({ key: "inp", name: s.inp, value: fill(s.ms, { ms: number(psi.inpMs) }), rating: rate.inp(psi.inpMs) });
  if (psi?.cls != null) metrics.push({ key: "cls", name: s.cls, value: number(psi.cls, 2), rating: rate.cls(psi.cls) });

  return (
    <section className="d3-seo-speed-col" aria-label={label}>
      <h4 className="d3-seo-checks-title">{label}</h4>
      {psi ? (
        <>
          {psi.perfScore !== null && (
            <p className="d3-seo-perf" data-rating={rate.perf(psi.perfScore)}>
              <strong>{psi.perfScore}</strong>
              <span>
                {s.perf} · {s.rating[rate.perf(psi.perfScore)]}
              </span>
            </p>
          )}
          <dl className="d3-seo-metrics">
            {metrics.map((metric) => (
              <div key={metric.key} data-rating={metric.rating}>
                <dt>{metric.name}</dt>
                <dd>
                  <strong>{metric.value}</strong> <span>{s.rating[metric.rating]}</span>
                </dd>
              </div>
            ))}
          </dl>
          <p className="d3-tool-hint">{psi.fieldData ? s.field : s.lab}</p>
        </>
      ) : (
        <p className="d3-tool-hint">{s.none}</p>
      )}
    </section>
  );
}

function CheckRow({ row, finding, copy }: { row: SeoCheckRow; finding: SeoFinding | undefined; copy: SeoCopy }) {
  const text = copy.checks[row.id];
  const r = copy.result;
  const head = (
    <>
      <span className="d3-seo-mark" aria-hidden />
      <span className="d3-seo-check-name">{text.name}</span>
      <span className="d3-seo-check-status">{row.status === "fail" ? copy.levels[row.level] : r.status[row.status]}</span>
    </>
  );
  if (row.status !== "fail") {
    return (
      <li className="d3-seo-check" data-status={row.status} data-level={row.level}>
        <div className="d3-seo-check-head">{head}</div>
      </li>
    );
  }
  return (
    <li className="d3-seo-check" data-status="fail" data-level={row.level}>
      <details>
        <summary className="d3-seo-check-head">{head}</summary>
        <FindingBody finding={finding} why={text.why} fix={text.fix} copy={copy} />
      </details>
    </li>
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
        <FindingBody finding={finding} why={text.why} fix={text.fix} copy={copy} />
      </div>
    </li>
  );
}

function FindingBody({ finding, why, fix, copy }: { finding: SeoFinding | undefined; why: string; fix: string; copy: SeoCopy }) {
  const r = copy.result;
  return (
    <dl className="d3-tool-finding-body">
      <div>
        <dt>{r.why}</dt>
        <dd>{why}</dd>
      </div>
      <div>
        <dt>{r.fix}</dt>
        <dd>{fix}</dd>
      </div>
      {finding && finding.evidence.length > 0 && (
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
  );
}
