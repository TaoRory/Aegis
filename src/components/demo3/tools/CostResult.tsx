import type { ToolUi } from "@/content/main/tools/hub";
import type { CostCopy } from "@/content/main/tools/team-cost";
import { fill } from "@/lib/fill";
import { compareTeamCost, COST_VERSION, type CostInput } from "@/lib/tools/team-cost";

/**
 * Phần kết quả của bảng tính chi phí đội Marketing, dùng ở trang công cụ và ở trang báo cáo gửi qua email.
 * Tổng mỗi bên luôn hiện; con số chênh lệch chỉ hiện khi hai phương án so được với nhau (xem src/lib/tools/team-cost.ts).
 */
export function CostResult({ lang, copy, ui, input, headingId }: { lang: "vi" | "en"; copy: CostCopy; ui: ToolUi; input: CostInput; headingId: string }) {
  const r = copy.result;
  const result = compareTeamCost(input);
  const number = new Intl.NumberFormat(lang === "vi" ? "vi-VN" : "en-US", { maximumFractionDigits: 2 });
  const sides = [
    {
      id: "inhouse",
      title: r.inhouseTitle,
      total: result.inhouse.total,
      lines: [
        [r.lines.staff, result.inhouse.staff],
        [r.lines.tools, result.inhouse.tools],
        [r.lines.management, result.inhouse.management],
        [r.lines.hiring, result.inhouse.hiring],
      ] as [string, number][],
    },
    {
      id: "outsource",
      title: r.outsourceTitle,
      total: result.outsource.total,
      lines: [
        [r.lines.fee, result.outsource.fee],
        [r.lines.internal, result.outsource.internal],
        [r.lines.extra, result.outsource.extra],
        [r.lines.tools, result.outsource.tools],
      ] as [string, number][],
    },
  ];
  const covered = (row: { inhouse: boolean; outsource: boolean }) => (row.inhouse && row.outsource ? r.covered.both : row.inhouse ? r.covered.inhouse : row.outsource ? r.covered.outsource : r.covered.neither);

  return (
    <>
      <header className="d3-tool-result-head">
        <h2 id={headingId} className="d2-h3">
          {ui.resultTitle}
        </h2>
        <p className="d3-tool-hint">{r.unitNote}</p>
      </header>

      <div className="d3-tool-figures">
        {sides.map((side) => (
          <div key={side.id} className="d3-tool-figure" data-cost-side={side.id}>
            <p className="d3-tool-figure-label">{side.title}</p>
            <p className="d3-tool-score d3-cost-total">
              <strong>{number.format(side.total)}</strong>
            </p>
            <dl className="d3-cost-lines">
              {side.lines.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{number.format(value)}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>

      {result.comparable && result.lower ? (
        <div className="d3-tool-block" data-cost-diff={result.lower}>
          <h3 className="d3-tool-block-title">{r.diffTitle}</h3>
          <p className="d2-lead">{fill(r.lower[result.lower], { n: number.format(result.difference ?? 0) })}</p>
          <p className="d3-tool-hint mt-3">{r.diffNote}</p>
        </div>
      ) : (
        <div className="d3-tool-notice" data-cost-blocked="">
          <strong>{r.blockedTitle}</strong>
          <span>{r.blockedLead}</span>
          <ul className="d3-tool-plain d3-cost-reasons">
            {result.blockers.map((blocker) => (
              <li key={blocker}>{copy.result.blockers[blocker]}</li>
            ))}
          </ul>
        </div>
      )}

      {result.scope.length > 0 && (
        <div className="d3-tool-block">
          <h3 className="d3-tool-block-title">{r.scopeTitle}</h3>
          <dl className="d3-cost-lines">
            {result.scope.map((row) => (
              <div key={row.id} data-cost-covered={row.inhouse && row.outsource ? "both" : "partial"}>
                <dt>
                  {copy.scope.items[row.id]}: {number.format(row.qty)}
                </dt>
                <dd>{covered(row)}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {result.gaps.length > 0 && (
        <div className="d3-tool-block" data-cost-gaps="">
          <h3 className="d3-tool-block-title">{r.gapsTitle}</h3>
          <p className="d3-tool-hint">{r.gapsLead}</p>
          <ul className="d3-tool-plain mt-3">
            {result.gaps.map((gap) => (
              <li key={gap}>{r.gaps[gap]}</li>
            ))}
          </ul>
        </div>
      )}

      <details className="d3-tool-more">
        <summary>{copy.criteriaTitle}</summary>
        <ul className="d3-tool-plain">
          {copy.criteria.map((line) => (
            <li key={line}>{line}</li>
          ))}
          <li>{fill(ui.version, { v: COST_VERSION })}</li>
        </ul>
      </details>
    </>
  );
}
