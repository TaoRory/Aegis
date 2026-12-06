import "server-only";

/**
 * Tích hợp gửi thông tin liên hệ nay nằm ở src/lib/leads (một kiểu Lead, hai nơi nhận: email qua Resend + Slack).
 * File này chỉ giữ tên cũ cho các trang đang hỏi "form đã kết nối chưa" (website chính, /demo1, /demo2, Factory, Studio).
 * Quy tắc gửi, biến môi trường: xem src/lib/leads/deliver.ts.
 */
export { isLeadDeliveryConfigured as isContactDeliveryConfigured } from "@/lib/leads/deliver";
