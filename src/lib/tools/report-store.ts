import "server-only";

import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

import { siteConfig } from "@/config/site";
import type { ToolId } from "@/content/main/tools/hub";

import { isReportId, readStoredReport, REPORT_TTL_SECONDS, type StoredReport } from "./report";

/**
 * Kho lưu và gửi báo cáo qua email. Website không có cơ sở dữ liệu: bản báo cáo nằm trên Upstash Redis (gọi REST, cùng kho
 * với bộ giới hạn tần suất), tự hết hạn sau REPORT_TTL_DAYS ngày. Email gửi qua Resend.
 *
 * Biến môi trường (đặt trên Vercel, KHÔNG đưa vào repo; xem .env.example):
 *   UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN   kho lưu
 *   RESEND_API_KEY, CONTACT_FROM_EMAIL                 gửi email; địa chỉ gửi phải thuộc tên miền đã xác minh trên Resend
 *                                                      (địa chỉ thử của Resend chỉ gửi được tới chính chủ tài khoản)
 *   NEXT_PUBLIC_SITE_URL (hoặc địa chỉ production Vercel tự đặt)   để dựng liên kết trong email
 * Thiếu một biến: nút "Gửi báo cáo qua email" ẩn, khách vẫn in hoặc lưu PDF được.
 */
export function isReportConfigured() {
  return Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN && process.env.RESEND_API_KEY && process.env.CONTACT_FROM_EMAIL && siteConfig.url);
}

const TIMEOUT_MS = 5_000;

/** Chạy một lệnh Redis qua REST của Upstash. Trả `undefined` khi kho lỗi hoặc chưa cấu hình (khác với `null` = khoá không có) */
async function redis(command: (string | number)[]): Promise<unknown> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return undefined;
  try {
    const response = await fetch(url.replace(/\/$/, ""), {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(command),
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
    if (!response.ok) {
      console.error(`[report] kho lưu trả về lỗi ${response.status}`);
      return undefined;
    }
    const data = (await response.json()) as { result?: unknown };
    return data.result ?? null;
  } catch (error) {
    console.error("[report] kho lưu không trả lời:", error instanceof Error ? error.name : "lỗi không rõ");
    return undefined;
  }
}

/**
 * Chữ ký của máy chủ trên một kết quả do chính nó làm ra (kết quả kiểm tra website, kế hoạch do AI soạn).
 * Khi khách xin lưu báo cáo, máy chủ chỉ nhận lại đúng kết quả đã ký: không ai dựng được một "báo cáo Aegis" với nội dung tuỳ ý.
 * Khoá ký suy ra từ khoá của kho lưu (báo cáo chỉ bật khi có kho), nên không cần thêm biến môi trường. Chưa bật báo cáo thì không ký.
 */
export function signResult(tool: ToolId, payload: unknown): string | undefined {
  const secret = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!secret || !isReportConfigured()) return undefined;
  return createHmac("sha256", `aegis-report-sign:${secret}`).update(`${tool}:${JSON.stringify(payload)}`).digest("base64url");
}

export function verifyResult(tool: ToolId, payload: unknown, sig: unknown): boolean {
  const expected = signResult(tool, payload);
  if (!expected || typeof sig !== "string") return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(sig);
  return a.length === b.length && timingSafeEqual(a, b);
}

const key = (id: string) => `report:${id}`;

/** Lưu báo cáo, trả mã báo cáo; null khi kho lỗi */
export async function saveReport(report: StoredReport): Promise<string | null> {
  const id = randomBytes(18).toString("base64url");
  const result = await redis(["SET", key(id), JSON.stringify(report), "EX", REPORT_TTL_SECONDS]);
  return result === "OK" ? id : null;
}

export async function deleteReport(id: string): Promise<void> {
  await redis(["DEL", key(id)]);
}

/** Đọc báo cáo theo mã. null: không có, đã hết hạn, hoặc kho lỗi (trang báo cáo khi đó nói rõ là không mở được) */
export async function loadReport(id: string): Promise<StoredReport | null> {
  if (!isReportId(id)) return null;
  const raw = await redis(["GET", key(id)]);
  if (typeof raw !== "string") return null;
  try {
    return readStoredReport(JSON.parse(raw));
  } catch {
    return null;
  }
}

/** Gửi một email qua Resend. Trả true khi Resend nhận thư (2xx). Không ghi địa chỉ người nhận ra log. */
export async function sendReportEmail(message: { to: string; subject: string; text: string; html: string }): Promise<boolean> {
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.RESEND_API_KEY}` },
      body: JSON.stringify({ from: process.env.CONTACT_FROM_EMAIL, to: [message.to], subject: message.subject, text: message.text, html: message.html }),
      signal: AbortSignal.timeout(8_000),
    });
    if (!response.ok) console.error(`[report] Resend trả về lỗi ${response.status}`);
    return response.ok;
  } catch (error) {
    console.error("[report] Resend không gửi được:", error instanceof Error ? error.name : "lỗi không rõ");
    return false;
  }
}
