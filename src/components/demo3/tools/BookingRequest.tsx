"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";

import type { ToolId } from "@/content/main/tools/hub";
import { track } from "@/lib/analytics";
import type { BookingErrors } from "@/lib/tools/booking";

/**
 * Form yêu cầu đặt lịch tư vấn, hiện sau kết quả của một công cụ. Gửi qua cổng lead chung (/api/contact, kind "tool").
 * - Không giả lập thành công: chỉ báo "đã nhận yêu cầu" khi máy chủ trả ok; kênh nhận chưa cấu hình thì hiện "chờ kết nối" và khoá nút.
 * - Website không chốt lịch: khách nêu khung giờ mong muốn, đội Aegis liên hệ lại để xác nhận.
 * - `payload()` trả phần tóm tắt của công cụ (câu trả lời, điểm…) gửi kèm để đội Aegis xem trước buổi hẹn.
 */
export type BookingCopy = {
  title: string;
  lead: string;
  name: string;
  contact: string;
  company: string;
  slot: string;
  slotHint: string;
  need: string;
  send: string;
  doneTitle: string;
  doneBody: string;
  /** Lấy từ chữ của form liên hệ (src/content/contact-copy.ts) */
  errors: Record<string, string>;
  pending: string;
  pendingBody: string;
  cannotSend: string;
  sending: string;
};

type Status = { state: "idle" } | { state: "submitting" } | { state: "success" } | { state: "error"; code: string };
type Field = "name" | "contact" | "company" | "slot" | "need";
const EMPTY: Record<Field, string> = { name: "", contact: "", company: "", slot: "", need: "" };

export function BookingRequest({ lang, tool, copy, isConfigured, payload }: { lang: "vi" | "en"; tool: ToolId; copy: BookingCopy; isConfigured: boolean; payload: () => Record<string, unknown> }) {
  const uid = useId();
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<BookingErrors>({});
  const [status, setStatus] = useState<Status>({ state: "idle" });
  const startedAt = useRef(0);
  const leadId = useRef("");
  const honeypot = useRef<HTMLInputElement>(null);
  const doneRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    startedAt.current = performance.now();
    leadId.current = crypto.randomUUID?.() ?? "";
  }, []);

  useEffect(() => {
    if (status.state === "success") doneRef.current?.focus();
  }, [status.state]);

  const submitting = status.state === "submitting";

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting || !isConfigured) return;
    setStatus({ state: "submitting" });
    setErrors({});
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "tool",
          tool,
          lang,
          id: leadId.current,
          ...values,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone ?? "",
          ...payload(),
          website: honeypot.current?.value ?? "",
          elapsedMs: Math.round(performance.now() - startedAt.current),
        }),
      });
      const result = (await response.json().catch(() => null)) as { ok: true } | { ok: false; code: string; errors?: BookingErrors } | null;
      if (result?.ok) {
        setStatus({ state: "success" });
        track("meeting_requested", tool);
        return;
      }
      if (result && !result.ok && result.code === "VALIDATION" && result.errors) setErrors(result.errors);
      setStatus({ state: "error", code: result && !result.ok ? result.code : "DELIVERY_FAILED" });
    } catch {
      setStatus({ state: "error", code: "NETWORK" });
    }
  };

  if (status.state === "success") {
    return (
      <div ref={doneRef} tabIndex={-1} className="d3-tool-book d3-tool-done outline-none" role="status">
        <h3 className="d2-h3">{copy.doneTitle}</h3>
        <p className="d2-lead mt-3">{copy.doneBody}</p>
      </div>
    );
  }

  const field = (name: Field, label: string, options: { type?: string; autoComplete?: string; hint?: string; required?: boolean; area?: boolean } = {}) => {
    const id = `${uid}-${name}`;
    const error = errors[name];
    const describedBy = [options.hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
    const shared = {
      id,
      name,
      value: values[name],
      required: options.required,
      "aria-invalid": error ? true : undefined,
      "aria-describedby": describedBy,
      className: "d3-tool-input",
    };
    return (
      <div className={`d3-tool-field${options.area ? " d3-tool-field-wide" : ""}`}>
        <label htmlFor={id}>{label}</label>
        {options.area ? (
          <textarea {...shared} rows={3} onChange={(event) => setValues((prev) => ({ ...prev, [name]: event.target.value }))} />
        ) : (
          <input {...shared} type={options.type ?? "text"} autoComplete={options.autoComplete} onChange={(event) => setValues((prev) => ({ ...prev, [name]: event.target.value }))} />
        )}
        {options.hint && (
          <p id={`${id}-hint`} className="d3-tool-hint">
            {options.hint}
          </p>
        )}
        {error && (
          <p id={`${id}-error`} className="d3-tool-error">
            {error}
          </p>
        )}
      </div>
    );
  };

  return (
    <form className="d3-tool-book" onSubmit={submit} noValidate aria-labelledby={`${uid}-title`}>
      <h3 id={`${uid}-title`} className="d2-h3">
        {copy.title}
      </h3>
      <p className="d2-lead mt-3">{copy.lead}</p>
      <div className="d3-tool-fields">
        {field("name", copy.name, { autoComplete: "name", required: true })}
        {field("contact", copy.contact, { autoComplete: "email", required: true })}
        {field("company", copy.company, { autoComplete: "organization" })}
        {field("slot", copy.slot, { hint: copy.slotHint })}
        {field("need", copy.need, { area: true })}
        <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label htmlFor={`${uid}-website`}>Website</label>
          <input ref={honeypot} id={`${uid}-website`} name="website" type="text" tabIndex={-1} autoComplete="off" />
        </div>
      </div>
      {!isConfigured && (
        <div className="d3-tool-notice" role="note">
          <strong>{copy.pending}</strong>
          <span>{copy.pendingBody}</span>
        </div>
      )}
      {status.state === "error" && (
        <p className="d3-tool-notice" role="alert">
          {copy.errors[status.code] ?? copy.errors.DELIVERY_FAILED}
        </p>
      )}
      <div className="d3-tool-actions">
        <button type="submit" className="d2-btn d3-btn d2-btn-primary" disabled={!isConfigured || submitting}>
          {!isConfigured ? copy.cannotSend : submitting ? copy.sending : copy.send}
        </button>
      </div>
    </form>
  );
}
