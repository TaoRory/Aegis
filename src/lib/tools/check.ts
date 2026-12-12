import type { SeoSummary } from "./seo/score";

/** Trả lời của cổng POST /api/tools/check (trình duyệt dùng mã để hiện đúng thông báo, chữ nằm ở src/content/main/tools) */
export type ToolCheckCode = "BAD_REQUEST" | "INVALID_URL" | "FORBIDDEN_TARGET" | "RATE_LIMITED" | "NOT_CONFIGURED" | "BUSY" | "UPSTREAM";

export type ToolCheckResponse = { ok: true; summary: SeoSummary } | { ok: false; code: ToolCheckCode };
