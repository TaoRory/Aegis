import type { SiteLang } from "./routes";

/**
 * Chữ của các trang bản 2.0. Mỗi khối chỉ được thêm vào đây SAU khi chủ dự án duyệt bảng nháp (xem master plan, mục 13).
 * Hiện có: trang liên hệ (chữ theo đề xuất chuẩn hoá nội dung v2, 2026-12-08).
 */
export const contactCopy: Record<SiteLang, { title: string; lead: string }> = {
  vi: {
    title: "Chia sẻ nhu cầu của doanh nghiệp.",
    lead: "Khảo sát ngắn để Aegis hiểu mục tiêu và đề xuất giải pháp phù hợp.",
  },
  en: {
    title: "Tell us about your business needs.",
    lead: "A short survey so Aegis can understand your goals and propose the right solution.",
  },
};
