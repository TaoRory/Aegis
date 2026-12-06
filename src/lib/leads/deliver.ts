import "server-only";

import { emailPayload, slackPayload, type EmailStatus } from "./format";
import type { Lead } from "./schema";

/**
 * Gửi lead tới đội Aegis qua hai nơi nhận: email (Resend) và Slack (incoming webhook).
 *
 * Biến môi trường (đặt trên Vercel, KHÔNG đưa vào repo; xem .env.example):
 *   RESEND_API_KEY, CONTACT_TO_EMAIL   bật nơi nhận email
 *   CONTACT_FROM_EMAIL                 (tuỳ chọn) địa chỉ gửi đã xác minh trên Resend
 *   SLACK_LEADS_WEBHOOK_URL            bật nơi nhận Slack; đây là bí mật, không ghi ra log
 *   LEAD_PRIMARY_SINK                  "email" (mặc định) hoặc "slack": nơi nhận CHÍNH
 *
 * Quy tắc (không bao giờ báo thành công giả):
 * - Nơi nhận chính chưa cấu hình → NOT_CONFIGURED, form hiện "chờ kết nối".
 * - Chính nhận được → thành công. Nơi còn lại được gửi SAU khi đã trả lời khách (`defer`), lỗi thì chỉ ghi log.
 * - Chính lỗi → vẫn gửi ngay nơi còn lại kèm cảnh báo "bản duy nhất" để không mất lead, rồi báo DELIVERY_FAILED cho khách.
 */

type Sink = "email" | "slack";

const DEFAULT_FROM = "Aegis Website <onboarding@resend.dev>";
const TIMEOUT_MS = 8_000;

const configured: Record<Sink, () => boolean> = {
  email: () => Boolean(process.env.RESEND_API_KEY && process.env.CONTACT_TO_EMAIL),
  slack: () => /^https:\/\/hooks\.slack\.com\//.test(process.env.SLACK_LEADS_WEBHOOK_URL ?? ""),
};

function primarySink(): Sink {
  return process.env.LEAD_PRIMARY_SINK === "slack" ? "slack" : "email";
}

/** Form chỉ được phép gửi khi nơi nhận chính đã sẵn sàng */
export function isLeadDeliveryConfigured() {
  return configured[primarySink()]();
}

/**
 * POST JSON có giới hạn thời gian; thử lại MỘT lần khi lỗi mạng, 5xx hoặc 429.
 * Trả về true khi máy chủ bên kia nhận (2xx). Không ghi địa chỉ đích ra log (webhook Slack là bí mật).
 */
async function postJson(label: string, url: string, headers: Record<string, string>, body: unknown): Promise<boolean> {
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...headers },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (response.ok) return true;
      const retry = response.status >= 500 || response.status === 429;
      console.error(`[lead] ${label} trả về lỗi ${response.status} (lần ${attempt})`);
      if (!retry) return false;
    } catch (error) {
      console.error(`[lead] ${label} không gửi được (lần ${attempt}):`, error instanceof Error ? error.name : "lỗi không rõ");
    }
  }
  return false;
}

type SendOptions = { subjectTail?: string; onlyCopy?: boolean; email?: EmailStatus };

const send: Record<Sink, (lead: Lead, options: SendOptions) => Promise<boolean>> = {
  email: (lead, options) =>
    postJson(
      "Resend",
      "https://api.resend.com/emails",
      { Authorization: `Bearer ${process.env.RESEND_API_KEY}` },
      emailPayload(lead, {
        from: process.env.CONTACT_FROM_EMAIL || DEFAULT_FROM,
        to: process.env.CONTACT_TO_EMAIL ?? "",
        subjectTail: options.subjectTail,
        onlyCopy: options.onlyCopy,
      }),
    ),
  slack: (lead, options) => postJson("Slack", process.env.SLACK_LEADS_WEBHOOK_URL ?? "", {}, slackPayload(lead, { email: options.email ?? "off", when: new Date() })),
};

export type DeliveryResult = { ok: true } | { ok: false; code: "NOT_CONFIGURED" | "DELIVERY_FAILED"; rescued: boolean };

/**
 * @param defer hàm hẹn việc chạy sau khi đã trả lời (route truyền `after` của next/server); kiểm thử truyền hàm chạy ngay
 */
export async function deliverLead(lead: Lead, defer: (task: () => Promise<void>) => void, options: { subjectTail?: string } = {}): Promise<DeliveryResult> {
  const primary = primarySink();
  const secondary: Sink = primary === "email" ? "slack" : "email";
  if (!configured[primary]()) return { ok: false, code: "NOT_CONFIGURED", rescued: false };
  const hasSecondary = configured[secondary]();

  const first = await send[primary](lead, {
    subjectTail: options.subjectTail,
    // Slack là kênh chính: lúc này email (nếu có) chưa gửi
    email: hasSecondary ? "pending" : "off",
  });

  if (first) {
    if (hasSecondary) {
      defer(async () => {
        const ok = await send[secondary](lead, { subjectTail: options.subjectTail, email: "sent" });
        if (!ok) console.error(`[lead] ${lead.id}: nơi nhận phụ (${secondary}) lỗi; nơi nhận chính đã nhận`);
      });
    }
    return { ok: true };
  }

  // Kênh chính lỗi: cứu lead bằng kênh còn lại, có đánh dấu "bản duy nhất"
  const rescued = hasSecondary ? await send[secondary](lead, { subjectTail: options.subjectTail, onlyCopy: true, email: "failed" }) : false;
  console.error(`[lead] ${lead.id}: nơi nhận chính (${primary}) lỗi; ${rescued ? `đã lưu qua ${secondary}` : "KHÔNG nơi nào nhận được"}`);
  return { ok: false, code: "DELIVERY_FAILED", rescued };
}
