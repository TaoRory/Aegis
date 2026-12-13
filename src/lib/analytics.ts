/**
 * Sự kiện đo phễu công cụ miễn phí (đề xuất 2026-12-12). Website chỉ ghi được bốn sự kiện xảy ra trên trang;
 * các mốc sau đó (đã chốt lịch, đủ điều kiện, ký hợp đồng) do đội tư vấn ghi ngoài website.
 *
 * Chỉ gửi TÊN công cụ. Không gửi địa chỉ khách nhập, câu trả lời, điểm số hay thông tin liên hệ.
 * Không có mã đo lường (thiếu NEXT_PUBLIC_GA_ID, xem src/components/demo3/Analytics.tsx) thì hàm không làm gì.
 */
export type ToolEvent = "tool_started" | "report_ready" | "report_requested" | "meeting_requested";

export function track(event: ToolEvent, tool: "seo" | "tech" | "cost" | "plan") {
  if (typeof window === "undefined") return;
  const gtag = (window as { gtag?: (...args: unknown[]) => void }).gtag;
  if (typeof gtag === "function") gtag("event", event, { tool });
}
