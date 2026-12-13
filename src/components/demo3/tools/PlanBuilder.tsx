"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";

import type { ToolUi } from "@/content/main/tools/hub";
import type { PlanCopy } from "@/content/main/tools/marketing";
import { track } from "@/lib/analytics";
import { fill } from "@/lib/fill";
import { missingPlanFields, normalizePlanInput, PLAN_STAGES, planLimits, readPlan, type MarketingPlan, type PlanApiResponse, type PlanInput } from "@/lib/tools/marketing-plan";

import type { BookingCopy } from "./BookingRequest";
import { TextField } from "./fields";
import { PlanResult } from "./PlanResult";
import { printResult } from "./print";
import { ResultActions } from "./ResultActions";

/**
 * Công cụ "Kế hoạch Marketing 30 ngày": khách nhập thông tin → xác nhận lại MỘT mục tiêu (sửa được) → máy chủ nhờ AI soạn kế hoạch
 * theo khuôn và kiểm lại (POST /api/tools/plan) → hiện kế hoạch. Bản nháp và kế hoạch giữ trong sessionStorage của phiên.
 * Lỗi thì báo lỗi và giữ nguyên thông tin đã nhập; không dựng kế hoạch thay.
 * Khi khách gửi yêu cầu cho Aegis, chỉ thông tin khách đã nhập được gửi kèm, không gửi bản kế hoạch do AI soạn.
 */
type Done = { input: PlanInput; plan: MarketingPlan; sig: string | null };
type View = "form" | "confirm" | "result";

const STORAGE_KEY = "aegis-tool-plan-v1";
const emptyDraft = (): PlanInput => ({ stage: "", brand: "", industry: "", market: "", audience: "", product: "", goal: "", details: ["", "", ""], budget: "" });

export function PlanBuilder({ lang, copy, ui, booking, isConfigured, reportEnabled }: { lang: "vi" | "en"; copy: PlanCopy; ui: ToolUi; booking: BookingCopy; isConfigured: boolean; reportEnabled: boolean }) {
  const uid = useId();
  const [draft, setDraft] = useState<PlanInput>(emptyDraft);
  const [view, setView] = useState<View>("form");
  const [done, setDone] = useState<Done | null>(null);
  const [missing, setMissing] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [restored, setRestored] = useState(false);
  const didRestore = useRef(false);
  const started = useRef(false);
  const mountedAt = useRef(0);
  const honeypot = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLElement>(null);
  const resultRef = useRef<HTMLElement>(null);

  // Khôi phục bản nháp và kế hoạch của phiên (một lần)
  useEffect(() => {
    if (didRestore.current) return;
    didRestore.current = true;
    mountedAt.current = performance.now();
    const restore = () => {
      try {
        const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "null") as { draft?: unknown; done?: { input?: unknown; plan?: unknown; sig?: unknown } } | null;
        if (saved?.draft) setDraft(normalizePlanInput(saved.draft));
        const plan = readPlan(saved?.done?.plan);
        if (plan) {
          setDone({ input: normalizePlanInput(saved?.done?.input), plan, sig: typeof saved?.done?.sig === "string" ? saved.done.sig : null });
          setView("result");
        }
      } catch {}
      setRestored(true);
    };
    restore();
  }, []);

  useEffect(() => {
    if (!restored) return;
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ draft, done }));
    } catch {}
  }, [draft, done, restored]);

  const update = (patch: Partial<PlanInput>) => {
    setMissing([]);
    setError(null);
    if (!started.current) {
      started.current = true;
      track("tool_started", "plan");
    }
    setDraft((prev) => ({ ...prev, ...patch }));
  };
  const updateDetail = (index: number, value: string) => update({ details: draft.details.map((item, i) => (i === index ? value : item)) as PlanInput["details"] });

  const toConfirm = (event: FormEvent) => {
    event.preventDefault();
    const keys = missingPlanFields(normalizePlanInput(draft));
    if (keys.length > 0) {
      setMissing(keys.map((key) => (key === "stage" ? copy.stage.title : copy.fields[key].label)));
      return;
    }
    setView("confirm");
    requestAnimationFrame(() => confirmRef.current?.focus());
  };

  const create = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    const input = normalizePlanInput(draft);
    if (missingPlanFields(input).length > 0) {
      setError("VALIDATION");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/tools/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lang, input, website: honeypot.current?.value ?? "", elapsedMs: Math.round(performance.now() - mountedAt.current) }),
      });
      const result = (await response.json().catch(() => null)) as PlanApiResponse | null;
      const plan = result?.ok ? readPlan(result.plan) : null;
      if (result?.ok && plan) {
        setDone({ input: normalizePlanInput(result.input), plan, sig: typeof result.sig === "string" ? result.sig : null });
        setView("result");
        track("report_ready", "plan");
        requestAnimationFrame(() => resultRef.current?.focus());
      } else {
        setError(result && !result.ok ? result.code : "AI_FAILED");
      }
    } catch {
      setError("NETWORK");
    }
    setBusy(false);
  };

  const restart = () => {
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {}
    setDraft(emptyDraft());
    setDone(null);
    setMissing([]);
    setError(null);
    setView("form");
  };

  if (view === "result" && done) {
    return (
      <div className="d3-tool">
        <section ref={resultRef} tabIndex={-1} className="d3-tool-result outline-none" aria-labelledby={`${uid}-result`}>
          <PlanResult copy={copy} ui={ui} input={done.input} plan={done.plan} headingId={`${uid}-result`} />
          <ResultActions
            lang={lang}
            tool="plan"
            ui={ui}
            booking={{ ...booking, ...copy.invite }}
            isConfigured={isConfigured}
            payload={() => ({ plan: done.input })}
            report={reportEnabled && done.sig ? () => ({ plan: { input: done.input, plan: done.plan, sig: done.sig } }) : null}
            onPrint={() => printResult(resultRef.current)}
            extra={[
              { id: "edit", label: copy.result.edit, onClick: () => setView("form") },
              { id: "restart", label: ui.actions.restart, onClick: restart },
            ]}
          />
        </section>
      </div>
    );
  }

  const partTitle = (no: string, title: string) => (
    <h2 className="d3-tool-part-title">
      <span aria-hidden>{no}</span>
      {title}
    </h2>
  );

  if (view === "confirm") {
    const stage = draft.stage || "starting";
    const summary: [string, string][] = [
      [copy.fields.brand.label, draft.brand],
      [copy.fields.industry.label, draft.industry],
      [copy.fields.market.label, draft.market],
      [copy.fields.audience.label, draft.audience],
      [copy.fields.product.label, draft.product],
      [copy.stage.title, copy.stage.options[stage].label],
    ];
    return (
      <div className="d3-tool">
        <form className="d3-tool-form" onSubmit={create} noValidate data-plan-step="confirm">
          <section ref={confirmRef} tabIndex={-1} className="d3-tool-part outline-none">
            {partTitle("03", copy.parts.confirm)}
            <div className="d3-tool-part-body">
              <p className="d3-tool-hint">{copy.confirm.lead}</p>
              <TextField id={`${uid}-confirm-goal`} label={copy.confirm.goal} value={draft.goal} onChange={(goal) => update({ goal })} hint={copy.confirm.goalHint} area maxLength={planLimits.goal} />
              <div>
                <h3 className="d3-plan-summary-title">{copy.confirm.summary}</h3>
                <dl className="d3-cost-lines d3-plan-summary">
                  {summary.map(([label, value]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
              <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
                <label htmlFor={`${uid}-website`}>Website</label>
                <input ref={honeypot} id={`${uid}-website`} name="website" type="text" tabIndex={-1} autoComplete="off" />
              </div>
            </div>
          </section>

          <div className="d3-tool-submit">
            <div aria-live="polite">
              {busy && (
                <p className="d3-tool-notice" role="status" data-plan-busy="">
                  <strong>{copy.creating}</strong>
                  <span>{copy.creatingNote}</span>
                </p>
              )}
              {error && !busy && (
                <p className="d3-tool-notice" role="alert" data-plan-error={error}>
                  {copy.errors[error] ?? copy.errors.AI_FAILED}
                </p>
              )}
            </div>
            <div className="d3-tool-actions">
              <button type="submit" className="d2-btn d3-btn d2-btn-primary" disabled={busy}>
                {busy ? copy.creating : copy.confirm.create}
              </button>
              <button type="button" className="d2-btn d3-btn d2-btn-line" disabled={busy} onClick={() => setView("form")}>
                {copy.confirm.back}
              </button>
            </div>
          </div>
        </form>
      </div>
    );
  }

  const questions = draft.stage ? copy.details[draft.stage] : null;

  return (
    <div className="d3-tool">
      <form className="d3-tool-form" onSubmit={toConfirm} noValidate data-plan-step="form">
        <section className="d3-tool-part">
          {partTitle("01", copy.parts.business)}
          <div className="d3-tool-part-body">
            <TextField id={`${uid}-brand`} label={copy.fields.brand.label} value={draft.brand} onChange={(brand) => update({ brand })} maxLength={planLimits.brand} />
            <TextField id={`${uid}-industry`} label={copy.fields.industry.label} value={draft.industry} onChange={(industry) => update({ industry })} hint={copy.fields.industry.hint} maxLength={planLimits.industry} />
            <TextField id={`${uid}-market`} label={copy.fields.market.label} value={draft.market} onChange={(market) => update({ market })} hint={copy.fields.market.hint} maxLength={planLimits.market} />
            <TextField id={`${uid}-audience`} label={copy.fields.audience.label} value={draft.audience} onChange={(audience) => update({ audience })} hint={copy.fields.audience.hint} area maxLength={planLimits.audience} />
            <TextField id={`${uid}-product`} label={copy.fields.product.label} value={draft.product} onChange={(product) => update({ product })} area maxLength={planLimits.product} />
            <TextField id={`${uid}-goal`} label={copy.fields.goal.label} value={draft.goal} onChange={(goal) => update({ goal })} hint={copy.fields.goal.hint} area maxLength={planLimits.goal} />
          </div>
        </section>

        <section className="d3-tool-part">
          {partTitle("02", copy.parts.stage)}
          <div className="d3-tool-part-body">
            <fieldset className="d3-tool-question" data-plan-stage="">
              <legend>{copy.stage.title}</legend>
              <div className="d3-tool-choices">
                {PLAN_STAGES.map((stage) => (
                  <label key={stage} className="d3-tool-choice">
                    <input type="radio" name={`${uid}-stage`} checked={draft.stage === stage} onChange={() => update({ stage })} />
                    <span>{copy.stage.options[stage].label}</span>
                  </label>
                ))}
              </div>
              <p className="d3-tool-hint mt-3" aria-live="polite">
                {draft.stage ? copy.stage.options[draft.stage].hint : ""}
              </p>
            </fieldset>
            {questions && (
              <>
                <p className="d3-tool-hint">{copy.detailsNote}</p>
                {questions.map((question, index) => (
                  <TextField key={`${draft.stage}-${index}`} id={`${uid}-detail-${index}`} label={question.label} value={draft.details[index]} onChange={(value) => updateDetail(index, value)} hint={question.hint} area maxLength={planLimits.detail} />
                ))}
              </>
            )}
            <TextField id={`${uid}-budget`} label={copy.budget.label} value={draft.budget} onChange={(budget) => update({ budget })} hint={copy.budget.hint} maxLength={planLimits.budget} />
          </div>
        </section>

        <div className="d3-tool-submit">
          <div aria-live="polite">
            {missing.length > 0 && (
              <p className="d3-tool-notice" role="alert" data-plan-missing="">
                <strong>{fill(copy.incomplete, { n: missing.length })}</strong>
                <span>{missing.join(" · ")}</span>
              </p>
            )}
          </div>
          <button type="submit" className="d2-btn d3-btn d2-btn-primary">
            {copy.next}
          </button>
        </div>
      </form>
    </div>
  );
}
