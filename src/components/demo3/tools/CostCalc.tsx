"use client";

import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";

import type { ToolUi } from "@/content/main/tools/hub";
import type { CostCopy } from "@/content/main/tools/team-cost";
import { track } from "@/lib/analytics";
import { fill } from "@/lib/fill";
import { parseAmount, parseOptional } from "@/lib/tools/number";
import { COST_MAX_ROLES, COST_SCOPE_IDS, type CostInput, type CostScopeId } from "@/lib/tools/team-cost";

import type { BookingCopy } from "./BookingRequest";
import { CostResult } from "./CostResult";
import { TextField } from "./fields";
import { printResult } from "./print";
import { ResultActions } from "./ResultActions";

/**
 * Bảng tính "Chi phí đội Marketing": so sánh chi phí mỗi tháng của đội nội bộ và thuê ngoài trên cùng khối lượng việc.
 * Tính NGAY TRÊN TRÌNH DUYỆT bằng hàm thuần (src/lib/tools/team-cost.ts); bản nháp giữ trong sessionStorage của phiên.
 * Không có con số nào đặt sẵn. Khi khách gửi yêu cầu báo giá, chỉ khối lượng công việc được gửi kèm, không gửi các con số chi phí.
 */
type RoleDraft = { name: string; monthly: string; share: string };
type ScopeDraft = Record<CostScopeId, { qty: string; inhouse: boolean; outsource: boolean }>;
type Draft = { scope: ScopeDraft; roles: RoleDraft[]; inTools: string; inManagement: string; inHiring: string; fee: string; internal: string; extra: string; outTools: string };

const STORAGE_KEY = "aegis-tool-cost-v1";
const emptyRole = (): RoleDraft => ({ name: "", monthly: "", share: "" });
const emptyScope = (): ScopeDraft => Object.fromEntries(COST_SCOPE_IDS.map((id) => [id, { qty: "", inhouse: true, outsource: true }])) as ScopeDraft;
const emptyDraft = (): Draft => ({ scope: emptyScope(), roles: [emptyRole()], inTools: "", inManagement: "", inHiring: "", fee: "", internal: "", extra: "", outTools: "" });

function toInput(draft: Draft): CostInput {
  return {
    scope: Object.fromEntries(COST_SCOPE_IDS.map((id) => [id, { qty: parseAmount(draft.scope[id].qty), inhouse: draft.scope[id].inhouse, outsource: draft.scope[id].outsource }])),
    inhouse: {
      roles: draft.roles.map((role) => ({ name: role.name.trim(), monthly: parseAmount(role.monthly), share: role.share.trim() === "" ? null : Math.min(100, parseAmount(role.share)) })),
      tools: parseOptional(draft.inTools),
      management: parseOptional(draft.inManagement),
      hiring: parseOptional(draft.inHiring),
    },
    outsource: { fee: parseOptional(draft.fee), internal: parseOptional(draft.internal), extra: parseOptional(draft.extra), tools: parseOptional(draft.outTools) },
  };
}

export function CostCalc({ lang, copy, ui, booking, isConfigured, reportEnabled }: { lang: "vi" | "en"; copy: CostCopy; ui: ToolUi; booking: BookingCopy; isConfigured: boolean; reportEnabled: boolean }) {
  const uid = useId();
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [view, setView] = useState<"form" | "result">("form");
  const [empty, setEmpty] = useState(false);
  const [restored, setRestored] = useState(false);
  const didRestore = useRef(false);
  const started = useRef(false);
  const resultRef = useRef<HTMLElement>(null);

  // Khôi phục bản nháp của phiên (một lần)
  useEffect(() => {
    if (didRestore.current) return;
    didRestore.current = true;
    const restore = () => {
      try {
        const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "null") as { draft?: Partial<Draft>; view?: string } | null;
        if (saved?.draft) {
          const base = emptyDraft();
          const scope = Object.fromEntries(COST_SCOPE_IDS.map((id) => [id, { ...base.scope[id], ...saved.draft?.scope?.[id] }])) as ScopeDraft;
          const roles = Array.isArray(saved.draft.roles) && saved.draft.roles.length ? saved.draft.roles.slice(0, COST_MAX_ROLES).map((role) => ({ ...emptyRole(), ...role })) : base.roles;
          setDraft({ ...base, ...saved.draft, scope, roles });
          if (saved.view === "result") setView("result");
        }
      } catch {}
      setRestored(true);
    };
    restore();
  }, []);

  useEffect(() => {
    if (!restored) return;
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ draft, view }));
    } catch {}
  }, [draft, view, restored]);

  const input = useMemo(() => toInput(draft), [draft]);

  const touch = () => {
    setEmpty(false);
    if (started.current) return;
    started.current = true;
    track("tool_started", "cost");
  };
  const update = (patch: Partial<Draft>) => {
    touch();
    setDraft((prev) => ({ ...prev, ...patch }));
  };
  const updateScope = (id: CostScopeId, patch: Partial<ScopeDraft[CostScopeId]>) => {
    touch();
    setDraft((prev) => ({ ...prev, scope: { ...prev.scope, [id]: { ...prev.scope[id], ...patch } } }));
  };
  const updateRole = (index: number, patch: Partial<RoleDraft>) => {
    touch();
    setDraft((prev) => ({ ...prev, roles: prev.roles.map((role, i) => (i === index ? { ...role, ...patch } : role)) }));
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const hasCost = input.inhouse.roles.some((role) => role.monthly > 0) || [input.inhouse.tools, input.inhouse.management, input.inhouse.hiring, input.outsource.fee, input.outsource.internal, input.outsource.extra, input.outsource.tools].some((value) => (value ?? 0) > 0);
    if (!hasCost) {
      setEmpty(true);
      return;
    }
    setView("result");
    track("report_ready", "cost");
    requestAnimationFrame(() => resultRef.current?.focus());
  };

  const restart = () => {
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {}
    setDraft(emptyDraft());
    setEmpty(false);
    setView("form");
  };

  if (view === "result") {
    // Yêu cầu báo giá chỉ mang khối lượng công việc; bản báo cáo khách tự xin thì mang đủ số liệu để dựng lại kết quả
    const scope = Object.fromEntries(COST_SCOPE_IDS.filter((id) => (input.scope[id]?.qty ?? 0) > 0).map((id) => [id, input.scope[id]]));
    return (
      <div className="d3-tool">
        <section ref={resultRef} tabIndex={-1} className="d3-tool-result outline-none" aria-labelledby={`${uid}-result`}>
          <CostResult lang={lang} copy={copy} ui={ui} input={input} headingId={`${uid}-result`} />
          <ResultActions
            lang={lang}
            tool="cost"
            ui={ui}
            booking={{ ...booking, ...copy.quote }}
            isConfigured={isConfigured}
            bookLabel={copy.quote.action}
            payload={() => ({ cost: { scope } })}
            report={reportEnabled ? () => ({ cost: input }) : null}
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

  return (
    <div className="d3-tool">
      <form className="d3-tool-form" onSubmit={submit} noValidate>
        <section className="d3-tool-part">
          {partTitle("01", copy.parts.scope)}
          <div className="d3-tool-part-body">
            <p className="d3-tool-hint">{copy.scope.lead}</p>
            <div className="d3-cost-rows">
              {COST_SCOPE_IDS.map((id) => {
                const row = draft.scope[id];
                return (
                  <fieldset key={id} className="d3-cost-row" data-cost-scope={id}>
                    <legend>{copy.scope.items[id]}</legend>
                    <div className="d3-cost-row-body">
                      <div className="d3-tool-field">
                        <label htmlFor={`${uid}-scope-${id}`}>{copy.scope.qty}</label>
                        <input id={`${uid}-scope-${id}`} type="text" inputMode="decimal" autoComplete="off" value={row.qty} onChange={(event) => updateScope(id, { qty: event.target.value })} className="d3-tool-input" />
                      </div>
                      <div className="d3-tool-choices">
                        <label className="d3-tool-choice">
                          <input type="checkbox" checked={row.inhouse} onChange={(event) => updateScope(id, { inhouse: event.target.checked })} />
                          <span>{copy.scope.inhouse}</span>
                        </label>
                        <label className="d3-tool-choice">
                          <input type="checkbox" checked={row.outsource} onChange={(event) => updateScope(id, { outsource: event.target.checked })} />
                          <span>{copy.scope.outsource}</span>
                        </label>
                      </div>
                    </div>
                  </fieldset>
                );
              })}
            </div>
            <p className="d3-tool-hint">{copy.scope.adNote}</p>
          </div>
        </section>

        <section className="d3-tool-part">
          {partTitle("02", copy.parts.inhouse)}
          <div className="d3-tool-part-body">
            <p className="d3-tool-hint">
              {copy.inhouse.lead} {copy.unit}
            </p>
            {draft.roles.map((role, index) => (
              <fieldset key={index} className="d3-tool-task" data-cost-role={index}>
                <legend>{fill(copy.inhouse.role, { n: index + 1 })}</legend>
                <div className="d3-tool-task-grid d3-cost-role-grid">
                  <TextField id={`${uid}-role-${index}-name`} label={copy.inhouse.name} value={role.name} onChange={(name) => updateRole(index, { name })} placeholder={copy.inhouse.nameHint} maxLength={80} />
                  <TextField id={`${uid}-role-${index}-monthly`} label={copy.inhouse.monthly} value={role.monthly} onChange={(monthly) => updateRole(index, { monthly })} numeric />
                  <TextField id={`${uid}-role-${index}-share`} label={copy.inhouse.share} value={role.share} onChange={(share) => updateRole(index, { share })} numeric hint={index === 0 ? copy.inhouse.shareHint : undefined} />
                </div>
                {draft.roles.length > 1 && (
                  <button type="button" className="d3-tool-link" onClick={() => update({ roles: draft.roles.filter((_, i) => i !== index) })}>
                    {copy.inhouse.remove}
                  </button>
                )}
              </fieldset>
            ))}
            {draft.roles.length < COST_MAX_ROLES && (
              <button type="button" className="d3-tool-link" onClick={() => update({ roles: [...draft.roles, emptyRole()] })}>
                + {copy.inhouse.add}
              </button>
            )}
            <TextField id={`${uid}-in-tools`} label={copy.inhouse.tools} value={draft.inTools} onChange={(inTools) => update({ inTools })} numeric />
            <TextField id={`${uid}-in-management`} label={copy.inhouse.management} value={draft.inManagement} onChange={(inManagement) => update({ inManagement })} numeric />
            <TextField id={`${uid}-in-hiring`} label={copy.inhouse.hiring} value={draft.inHiring} onChange={(inHiring) => update({ inHiring })} numeric />
          </div>
        </section>

        <section className="d3-tool-part">
          {partTitle("03", copy.parts.outsource)}
          <div className="d3-tool-part-body">
            <p className="d3-tool-hint">
              {copy.outsource.lead} {copy.unit}
            </p>
            <TextField id={`${uid}-fee`} label={copy.outsource.fee} value={draft.fee} onChange={(fee) => update({ fee })} numeric />
            <TextField id={`${uid}-internal`} label={copy.outsource.internal} value={draft.internal} onChange={(internal) => update({ internal })} numeric hint={copy.outsource.internalHint} />
            <TextField id={`${uid}-extra`} label={copy.outsource.extra} value={draft.extra} onChange={(extra) => update({ extra })} numeric />
            <TextField id={`${uid}-out-tools`} label={copy.outsource.tools} value={draft.outTools} onChange={(outTools) => update({ outTools })} numeric />
          </div>
        </section>

        <div className="d3-tool-submit">
          <div aria-live="polite">
            {empty && (
              <p className="d3-tool-notice" role="alert">
                {copy.empty}
              </p>
            )}
          </div>
          <button type="submit" className="d2-btn d3-btn d2-btn-primary">
            {copy.submit}
          </button>
        </div>
      </form>
    </div>
  );
}
