"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";

import type { ToolId, ToolUi } from "@/content/main/tools/hub";
import { track } from "@/lib/analytics";
import { fill } from "@/lib/fill";
import { REPORT_TTL_DAYS } from "@/lib/tools/report";

/**
 * Xin liên kết báo cáo qua email (POST /api/tools/report). Khách chủ động yêu cầu thì máy chủ mới lưu bản kết quả (có thời hạn)
 * và gửi một liên kết riêng. Việc này KHÔNG tạo lead: không ai được giao gọi lại, email không vào danh sách nhận tin.
 * Chỉ báo "đã gửi" khi dịch vụ gửi email nhận thư; lỗi thì nói rõ và kết quả vẫn còn trên trang để in hoặc thử lại.
 */
type Status = { state: "idle" } | { state: "sending" } | { state: "sent"; email: string } | { state: "error"; code: string };

export function ReportRequest({ lang, tool, copy, snapshot }: { lang: "vi" | "en"; tool: ToolId; copy: ToolUi["report"]; snapshot: () => Record<string, unknown> }) {
  const uid = useId();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>({ state: "idle" });
  const startedAt = useRef(0);
  const honeypot = useRef<HTMLInputElement>(null);
  const doneRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    startedAt.current = performance.now();
  }, []);

  useEffect(() => {
    if (status.state === "sent") doneRef.current?.focus();
  }, [status.state]);

  const sending = status.state === "sending";

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (sending) return;
    setStatus({ state: "sending" });
    try {
      const response = await fetch("/api/tools/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tool, lang, email, ...snapshot(), website: honeypot.current?.value ?? "", elapsedMs: Math.round(performance.now() - startedAt.current) }),
      });
      const result = (await response.json().catch(() => null)) as { ok: true } | { ok: false; code: string } | null;
      if (result?.ok) {
        setStatus({ state: "sent", email: email.trim() });
        track("report_requested", tool);
        return;
      }
      setStatus({ state: "error", code: result && !result.ok ? result.code : "DELIVERY_FAILED" });
    } catch {
      setStatus({ state: "error", code: "NETWORK" });
    }
  };

  if (status.state === "sent") {
    return (
      <div ref={doneRef} tabIndex={-1} className="d3-tool-book d3-tool-done outline-none" role="status">
        <h3 className="d2-h3">{copy.doneTitle}</h3>
        <p className="d2-lead mt-3">{fill(copy.doneBody, { email: status.email, days: REPORT_TTL_DAYS })}</p>
        <button type="button" className="d3-tool-link mt-3" onClick={() => setStatus({ state: "idle" })}>
          {copy.again}
        </button>
      </div>
    );
  }

  const invalid = status.state === "error" && status.code === "INVALID_EMAIL";

  return (
    <form className="d3-tool-book" onSubmit={submit} noValidate aria-labelledby={`${uid}-title`} data-tool-report="">
      <h3 id={`${uid}-title`} className="d2-h3">
        {copy.title}
      </h3>
      <p className="d2-lead mt-3">{fill(copy.lead, { days: REPORT_TTL_DAYS })}</p>
      <div className="d3-tool-fields">
        <div className="d3-tool-field">
          <label htmlFor={`${uid}-email`}>{copy.email}</label>
          <input
            id={`${uid}-email`}
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={invalid ? true : undefined}
            className="d3-tool-input"
          />
        </div>
        <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label htmlFor={`${uid}-website`}>Website</label>
          <input ref={honeypot} id={`${uid}-website`} name="website" type="text" tabIndex={-1} autoComplete="off" />
        </div>
      </div>
      {status.state === "error" && (
        <p className="d3-tool-notice" role="alert">
          {copy.errors[status.code] ?? copy.errors.DELIVERY_FAILED}
        </p>
      )}
      <div className="d3-tool-actions">
        <button type="submit" className="d2-btn d3-btn d2-btn-primary" disabled={sending}>
          {sending ? copy.sending : copy.send}
        </button>
      </div>
    </form>
  );
}
