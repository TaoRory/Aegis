import "server-only";

import { readToolResult, type SeoToolResult } from "./types";

/**
 * Gọi cổng kiểm tra một trang của công cụ SEO trên VPS (hợp đồng public-check-v2; vẫn đọc được v1 trong lúc VPS chưa nâng cấp).
 *
 * Biến môi trường (đặt trên Vercel, KHÔNG đưa vào repo; xem .env.example):
 *   SEO_TOOL_URL    địa chỉ gốc của công cụ, không có "/" cuối
 *   SEO_TOOL_TOKEN  khoá chung với PUBLIC_CHECK_TOKEN trên VPS; đây là bí mật, không ghi ra log
 *
 * Công cụ không trả lời, trả sai hợp đồng hoặc quá giờ → UPSTREAM: website báo "chưa kiểm tra được", không dựng kết quả thay.
 */
export type SeoToolFailure = "NOT_CONFIGURED" | "INVALID_URL" | "FORBIDDEN_TARGET" | "BUSY" | "UPSTREAM";

/** Bản 2 đo thêm tốc độ bằng Google PageSpeed Insights (di động + máy tính song song); công cụ tự dừng ở 55 giây, website chờ thêm một nhịp cho đường truyền */
const TIMEOUT_MS = 60_000;

export function isSeoToolConfigured() {
  return Boolean(process.env.SEO_TOOL_URL && process.env.SEO_TOOL_TOKEN);
}

export async function callSeoTool(url: string): Promise<{ ok: true; result: SeoToolResult } | { ok: false; code: SeoToolFailure }> {
  if (!isSeoToolConfigured()) return { ok: false, code: "NOT_CONFIGURED" };
  const endpoint = `${(process.env.SEO_TOOL_URL ?? "").replace(/\/$/, "")}/api/public/check`;
  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.SEO_TOOL_TOKEN}` },
      body: JSON.stringify({ url }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
  } catch (error) {
    console.error("[tools] công cụ SEO không trả lời:", error instanceof Error ? error.name : "lỗi không rõ");
    return { ok: false, code: "UPSTREAM" };
  }

  if (response.status === 400) return { ok: false, code: "INVALID_URL" };
  if (response.status === 403) return { ok: false, code: "FORBIDDEN_TARGET" };
  if (response.status === 429) return { ok: false, code: "BUSY" };
  if (!response.ok) {
    // 401 / 503 ở đây là lỗi cấu hình giữa hai máy chủ (khoá lệch, cổng chưa bật), không phải lỗi của khách
    console.error(`[tools] công cụ SEO trả về lỗi ${response.status}`);
    return { ok: false, code: "UPSTREAM" };
  }

  const result = readToolResult(await response.json().catch(() => null));
  if (!result) {
    console.error("[tools] công cụ SEO trả về dữ liệu không đúng hợp đồng public-check");
    return { ok: false, code: "UPSTREAM" };
  }
  return { ok: true, result };
}
