import type { SiteLang } from "./routes";

/**
 * Chữ của các trang bản 2.0. Mỗi khối chỉ được thêm vào đây SAU khi chủ dự án duyệt bảng nháp (xem master plan, mục 13).
 * Hiện có: trang liên hệ, dùng nguyên chữ của trang liên hệ đang chạy trên website chính.
 */
export const contactCopy: Record<SiteLang, { title: string; lead: string }> = {
  vi: {
    title: "Kể cho Aegis về dự án của bạn",
    lead: "Mỗi màn một câu hỏi, khoảng một phút. Các câu sau đổi theo hạng mục bạn chọn.",
  },
  en: {
    title: "Tell us about your project",
    lead: "One question per screen, about a minute. Later questions adapt to the service you pick.",
  },
};
