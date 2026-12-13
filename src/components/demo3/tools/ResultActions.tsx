"use client";

import { useState } from "react";

import type { ToolId, ToolUi } from "@/content/main/tools/hub";

import { BookingRequest, type BookingCopy } from "./BookingRequest";
import { ReportRequest } from "./ReportRequest";

/**
 * Hàng nút sau kết quả của mọi công cụ: gửi yêu cầu cho Aegis (đặt lịch, hoặc báo giá ở bảng tính chi phí), in hoặc lưu PDF,
 * xin liên kết báo cáo qua email (chỉ khi máy chủ đã bật tính năng này), cùng các nút riêng của từng công cụ.
 * Mỗi lần chỉ mở một form. Khách có thể dừng ở kết quả: không form nào tự mở.
 */
export function ResultActions({
  lang,
  tool,
  ui,
  booking,
  isConfigured,
  bookLabel,
  payload,
  report,
  onPrint,
  extra = [],
}: {
  lang: "vi" | "en";
  tool: ToolId;
  ui: ToolUi;
  booking: BookingCopy;
  isConfigured: boolean;
  /** Nhãn của nút chính; mặc định "Đặt lịch tư vấn" */
  bookLabel?: string;
  /** Phần tóm tắt gửi kèm yêu cầu (xem src/lib/tools/booking.ts) */
  payload: () => Record<string, unknown>;
  /** Bản kết quả gửi lên để lưu và gửi liên kết (xem src/lib/tools/report.ts); null = tính năng chưa bật */
  report: (() => Record<string, unknown>) | null;
  onPrint: () => void;
  /** Nút riêng của từng công cụ; `id` thành thuộc tính data-tool-action để script và bài QA gọi đúng nút */
  extra?: { id: "edit" | "restart"; label: string; onClick: () => void }[];
}) {
  const [open, setOpen] = useState<"book" | "report" | null>(null);

  return (
    <>
      <div className="d3-tool-actions" data-tool-noprint="">
        <button type="button" className="d2-btn d3-btn d2-btn-primary" onClick={() => setOpen("book")} aria-expanded={open === "book"} data-tool-action="book">
          {bookLabel ?? ui.actions.book}
        </button>
        <button type="button" className="d2-btn d3-btn d2-btn-line" onClick={onPrint} data-tool-action="print">
          {ui.actions.print}
        </button>
        {report && (
          <button type="button" className="d2-btn d3-btn d2-btn-line" onClick={() => setOpen("report")} aria-expanded={open === "report"} data-tool-action="report">
            {ui.report.action}
          </button>
        )}
        {extra.map((item) => (
          <button key={item.id} type="button" className="d2-btn d3-btn d2-btn-line" onClick={item.onClick} data-tool-action={item.id}>
            {item.label}
          </button>
        ))}
      </div>
      {open === "book" && (
        <div data-tool-noprint="">
          <BookingRequest lang={lang} tool={tool} copy={booking} isConfigured={isConfigured} payload={payload} />
        </div>
      )}
      {open === "report" && report && (
        <div data-tool-noprint="">
          <ReportRequest lang={lang} tool={tool} copy={ui.report} snapshot={report} />
        </div>
      )}
    </>
  );
}
