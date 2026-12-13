import type { SeoSummary } from "./seo/score";

/** Trả lời của cổng POST /api/tools/check (trình duyệt dùng mã để hiện đúng thông báo, chữ nằm ở src/content/main/tools) */
export type ToolCheckCode = "BAD_REQUEST" | "INVALID_URL" | "FORBIDDEN_TARGET" | "RATE_LIMITED" | "NOT_CONFIGURED" | "BUSY" | "UPSTREAM";

/** `sig`: chữ ký của máy chủ trên bản tóm tắt, chỉ có khi tính năng gửi báo cáo qua email đang bật (src/lib/tools/report.ts) */
export type ToolCheckResponse = { ok: true; summary: SeoSummary; sig?: string } | { ok: false; code: ToolCheckCode };
