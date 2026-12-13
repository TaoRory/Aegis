import type { CSSProperties } from "react";

import type { ToolUi } from "@/content/main/tools/hub";
import type { TechCopy } from "@/content/main/tools/technology";
import { fill } from "@/lib/fill";
import { estimateHours, scoreTech, TECH_VERSION, type TechAnswers, type TechTask } from "@/lib/tools/technology";

/**
 * Phần kết quả của "Kiểm tra công nghệ", dùng ở trang công cụ và ở trang báo cáo gửi qua email.
 * Chấm lại từ câu trả lời mỗi lần dựng (hàm thuần), nên nơi nào dựng cũng ra cùng một kết quả.
 * `hourlyCost` chỉ có ở trang công cụ: chi phí mỗi giờ không rời trình duyệt của khách.
 */
export function TechResult({
  lang,
  copy,
  ui,
  answers,
  tasks,
  reviewHours,
  hourlyCost,
  headingId,
}: {
  lang: "vi" | "en";
  copy: TechCopy;
  ui: ToolUi;
  answers: TechAnswers;
  tasks: TechTask[];
  reviewHours: number;
  hourlyCost: number | null;
  headingId: string;
}) {
  const r = copy.result;
  const number = new Intl.NumberFormat(lang === "vi" ? "vi-VN" : "en-US", { maximumFractionDigits: 1 });
  const score = scoreTech(answers);
  const time = estimateHours(tasks, reviewHours, hourlyCost);
  const weakest = score.weakest[0];
  const neverRestored = answers.q14 === 0 || answers.q14 === 1;

  return (
    <>
      <header className="d3-tool-result-head">
        <h2 id={headingId} className="d2-h3">
          {ui.resultTitle}
        </h2>
      </header>

      <div className="d3-tool-figures">
        <div className="d3-tool-figure">
          <p className="d3-tool-figure-label">{r.hoursTitle}</p>
          {time.saved !== null && time.saved > 0 && (
            <p className="d3-tool-score">
              <strong>{number.format(time.saved)}</strong>
              <span>{r.savedUnit}</span>
            </p>
          )}
          {time.current === 0 ? (
            <p className="d2-lead">{r.noTasks}</p>
          ) : (
            <>
              <p className="d2-lead">{fill(r.current, { n: number.format(time.current) })}</p>
              {time.saved === null && <p className="d2-lead">{r.noRatio}</p>}
              {time.saved !== null && time.saved >= 0 && <p className="d2-lead">{fill(r.saved, { n: number.format(time.saved) })}</p>}
              {time.saved !== null && time.saved < 0 && <p className="d2-lead">{fill(r.negative, { n: number.format(-time.saved) })}</p>}
              {time.value !== null && time.value > 0 && (
                <p className="d3-tool-hint">
                  {fill(r.value, { v: number.format(time.value) })} {r.valueNote}
                </p>
              )}
            </>
          )}
        </div>
        <div className="d3-tool-figure">
          <p className="d3-tool-figure-label">{r.scoreTitle}</p>
          {score.score !== null && score.band ? (
            <>
              <p className="d3-tool-score">
                <strong>{score.score}</strong>
                <span>/100</span>
              </p>
              <p className="d2-lead">{copy.bands[score.band]}</p>
            </>
          ) : (
            <p className="d2-lead">{ui.noScore}</p>
          )}
          <p className="d3-tool-hint">{fill(ui.coverageNote, { n: Math.round(score.coverage * 100) })}</p>
        </div>
      </div>

      <div className="d3-tool-block">
        <h3 className="d3-tool-block-title">{r.groupsTitle}</h3>
        <dl className="d3-tool-groups">
          {score.groups.map((group) => (
            <div key={group.id}>
              <dt>{copy.groups[group.id]}</dt>
              <dd>
                <span className="d3-tool-group-score">{group.score === null ? r.notMeasured : group.score}</span>
                <span className="d3-tool-bar" style={{ "--v": group.score ?? 0 } as CSSProperties} aria-hidden />
              </dd>
            </div>
          ))}
        </dl>
      </div>

      {weakest && (
        <div className="d3-tool-block">
          <h3 className="d3-tool-block-title">{r.tipTitle}</h3>
          <p className="d3-tool-tip-name">{copy.questions[weakest.id].short}</p>
          <p className="d2-lead">{copy.questions[weakest.id].tip}</p>
        </div>
      )}

      {neverRestored && <p className="d3-tool-notice">{r.restoreNote}</p>}

      <details className="d3-tool-more">
        <summary>{ui.criteria}</summary>
        <ul className="d3-tool-plain">
          {copy.criteria.map((line) => (
            <li key={line}>{line}</li>
          ))}
          <li>{fill(ui.version, { v: TECH_VERSION })}</li>
        </ul>
      </details>
    </>
  );
}
