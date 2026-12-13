import type { ToolUi } from "@/content/main/tools/hub";
import type { PlanCopy } from "@/content/main/tools/marketing";
import { fill } from "@/lib/fill";
import { PLAN_VERSION, type MarketingPlan, type PlanInput } from "@/lib/tools/marketing-plan";

/**
 * Phần kết quả của "Kế hoạch Marketing 30 ngày", dùng ở trang công cụ và ở trang báo cáo gửi qua email.
 * Luôn ghi rõ kế hoạch do AI soạn từ thông tin doanh nghiệp khai. Không thêm con số hay lời hứa nào ngoài bản kế hoạch đã qua kiểm.
 */
export function PlanResult({ copy, ui, input, plan, headingId }: { copy: PlanCopy; ui: ToolUi; input: PlanInput; plan: MarketingPlan; headingId: string }) {
  const r = copy.result;
  return (
    <>
      <header className="d3-tool-result-head">
        <h2 id={headingId} className="d2-h3">
          {ui.resultTitle}
        </h2>
        <dl className="d3-tool-meta">
          <div>
            <dt>{copy.fields.brand.label}</dt>
            <dd className="d3-tool-url">{input.brand}</dd>
          </div>
        </dl>
      </header>

      <p className="d3-tool-notice" data-plan-ai="">
        {r.aiNote}
      </p>

      <div className="d3-tool-block" data-plan-goal="">
        <h3 className="d3-tool-block-title">{r.goalTitle}</h3>
        <p className="d2-lead">{plan.goal}</p>
      </div>

      <div className="d3-tool-block" data-plan-channel="">
        <h3 className="d3-tool-block-title">{r.channelTitle}</h3>
        <p className="d3-plan-channel">{plan.channel.name}</p>
        <p className="d3-plan-text mt-3">{plan.channel.reason}</p>
      </div>

      <div className="d3-tool-block">
        <h3 className="d3-tool-block-title">{r.experimentsTitle}</h3>
        <ol className="d3-tool-findings">
          {plan.experiments.map((item, index) => (
            <li key={index} className="d3-tool-finding d3-plan-item" data-plan-experiment="">
              <span className="d3-tool-finding-no" aria-hidden>
                {String(index + 1).padStart(2, "0")}
              </span>
              <div>
                <h4 className="d3-tool-finding-name d3-plan-name">{item.title}</h4>
                <dl className="d3-tool-finding-body">
                  <div>
                    <dt>{r.action}</dt>
                    <dd>{item.action}</dd>
                  </div>
                  <div>
                    <dt>{r.measure}</dt>
                    <dd>{item.measure}</dd>
                  </div>
                </dl>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <div className="d3-tool-block">
        <h3 className="d3-tool-block-title">{r.captureTitle}</h3>
        <p className="d3-plan-text">{plan.capture}</p>
      </div>

      <div className="d3-tool-block">
        <h3 className="d3-tool-block-title">{r.weeksTitle}</h3>
        <div className="d3-plan-weeks">
          {plan.weeks.map((week, index) => (
            <section key={index} className="d3-plan-week" data-plan-week="">
              <h4 className="d3-plan-week-title">
                <span>{fill(r.week, { n: index + 1 })}</span>
                {week.focus}
              </h4>
              <ul className="d3-plan-tasks">
                {week.tasks.map((task, taskIndex) => (
                  <li key={taskIndex} className="d3-plan-item">
                    <dl className="d3-tool-finding-body">
                      <div>
                        <dt>{r.task}</dt>
                        <dd className="font-semibold">{task.task}</dd>
                      </div>
                      <div>
                        <dt>{r.owner}</dt>
                        <dd>{task.owner}</dd>
                      </div>
                      <div>
                        <dt>{r.done}</dt>
                        <dd>{task.done}</dd>
                      </div>
                    </dl>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>

      <div className="d3-tool-block">
        <h3 className="d3-tool-block-title">{r.resourcesTitle}</h3>
        <ul className="d3-tool-plain d3-plan-list">
          {plan.resources.map((line, index) => (
            <li key={index}>{line}</li>
          ))}
        </ul>
      </div>

      {plan.assumptions.length > 0 && (
        <div className="d3-tool-block" data-plan-assumptions="">
          <h3 className="d3-tool-block-title">{r.assumptionsTitle}</h3>
          <p className="d3-tool-hint">{r.assumptionsLead}</p>
          <ul className="d3-tool-plain d3-plan-list mt-3">
            {plan.assumptions.map((line, index) => (
              <li key={index}>{line}</li>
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
          <li>{fill(ui.version, { v: PLAN_VERSION })}</li>
        </ul>
      </details>
    </>
  );
}
