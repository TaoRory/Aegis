"use client";

import { useRef } from "react";

import { printResult } from "./print";

/** Nút in hoặc lưu PDF ở trang báo cáo đã lưu: mở các mục gập trong vùng kết quả chứa nút rồi gọi lệnh in của trình duyệt */
export function PrintButton({ label }: { label: string }) {
  const ref = useRef<HTMLButtonElement>(null);
  return (
    <button ref={ref} type="button" className="d2-btn d3-btn d2-btn-primary" onClick={() => printResult(ref.current?.closest<HTMLElement>(".d3-tool-result") ?? null)}>
      {label}
    </button>
  );
}
