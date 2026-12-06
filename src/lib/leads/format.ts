import { isEmail } from "@/lib/contact/schema";

import { LEAD_KIND_LABEL, type Lead } from "./schema";

/**
 * Chuyển một Lead thành nội dung gửi đi: email (Resend) và tin Slack (Block Kit).
 * Thuần chuỗi, không gọi mạng, không đọc biến môi trường: kiểm thử được từng ký tự.
 * Chữ trong tin là tiếng Việt vì người đọc là đội Aegis, bất kể khách điền form bằng ngôn ngữ nào.
 */

/** Lời nhắn dài quá thì cắt, để tin Slack không vượt giới hạn 3.000 ký tự của một khối */
export const SLACK_MESSAGE_MAX = 2500;
const SLACK_BLOCK_MAX = 2900;

const EMPTY = "(không có)";

function escapeHtml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

/** Slack chỉ yêu cầu thoát ba ký tự này; không thoát thì khách gõ <!channel> sẽ réo cả kênh */
export function escapeSlack(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

const cut = (value: string, max: number) => (value.length > max ? `${value.slice(0, max - 1)}…` : value);

function people(lead: Lead): [string, string][] {
  return [
    ["Họ tên", lead.name],
    ["Liên hệ", lead.contact],
    ["Công ty", lead.company || "(không cung cấp)"],
  ];
}

function sourceLine(lead: Lead) {
  const utm = Object.entries(lead.source.utm).map(([key, value]) => `${key}=${value}`);
  return [lead.source.path || "(không rõ trang)", ...utm].join(" · ");
}

/** Giờ Việt Nam, dạng 05/12/2026 14:03 */
export function vnTime(when: Date) {
  return new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }).format(when);
}

function htmlTable(rows: [string, string][]) {
  return `<table style="font-family:sans-serif;border-collapse:collapse">${rows
    .map(([k, v]) => `<tr><td style="padding:4px 16px 4px 0;color:#555;vertical-align:top">${escapeHtml(k)}</td><td style="padding:4px 0"><strong>${escapeHtml(v)}</strong></td></tr>`)
    .join("")}</table>`;
}

export type EmailOptions = {
  from: string;
  to: string;
  /** Thêm vào cuối tiêu đề (ví dụ mốc thời gian khách chọn) */
  subjectTail?: string;
  /** Slack (kênh chính) gửi lỗi: email này là bản duy nhất */
  onlyCopy?: boolean;
};

/** Thân yêu cầu gửi tới Resend (POST https://api.resend.com/emails) */
export function emailPayload(lead: Lead, options: EmailOptions) {
  const kind = LEAD_KIND_LABEL[lead.kind];
  const who = people(lead);
  const message = lead.message || EMPTY;
  const meta: [string, string][] = [
    ["Nguồn", sourceLine(lead)],
    ["Mã lead", lead.id],
  ];
  const warning = options.onlyCopy ? "Kênh chính gửi lỗi. Đây là bản duy nhất của lead này." : "";

  const text = [
    ...(warning ? [warning, ""] : []),
    ...who.map(([k, v]) => `${k}: ${v}`),
    "",
    `Loại: ${kind}`,
    `Nội dung: ${lead.topic}`,
    ...lead.details.map(([k, v]) => `${k}: ${v}`),
    "",
    "Mô tả thêm:",
    message,
    "",
    ...meta.map(([k, v]) => `${k}: ${v}`),
  ].join("\n");

  const html = `
    ${warning ? `<p style="font-family:sans-serif;font-weight:bold">${escapeHtml(warning)}</p>` : ""}
    <h2 style="font-family:sans-serif">${escapeHtml(`${kind}: ${lead.topic}`)}</h2>
    ${htmlTable(who)}
    <h3 style="font-family:sans-serif;margin-top:20px">Nhu cầu</h3>
    ${htmlTable(lead.details)}
    <p style="font-family:sans-serif;color:#555;margin-top:16px">Mô tả thêm:</p>
    <p style="font-family:sans-serif;white-space:pre-wrap">${escapeHtml(message)}</p>
    <hr style="border:0;border-top:1px solid #ddd;margin:20px 0" />
    ${htmlTable(meta)}`;

  return {
    from: options.from,
    to: [options.to],
    // Chỉ đặt reply_to khi khách để lại email (không phải số điện thoại)
    ...(isEmail(lead.contact) && { reply_to: lead.contact }),
    subject: [options.onlyCopy && "[Bản duy nhất]", "[Website Aegis]", lead.topic, "–", lead.name, options.subjectTail && `– ${options.subjectTail}`].filter(Boolean).join(" "),
    text,
    html,
  };
}

/** Trạng thái của email lúc tin Slack được gửi (ghi ở dòng cuối tin) */
export type EmailStatus = "sent" | "failed" | "pending" | "off";

const EMAIL_STATUS_TEXT: Record<EmailStatus, string> = {
  sent: "Email: đã gửi",
  failed: "Email: LỖI",
  pending: "Email: đang gửi",
  off: "Email: chưa cấu hình",
};

/** Thân yêu cầu gửi tới Slack incoming webhook */
export function slackPayload(lead: Lead, status: { email: EmailStatus; when: Date }) {
  const kind = LEAD_KIND_LABEL[lead.kind];
  const title = cut(`Lead mới · ${kind} · ${lead.topic}`, 150);
  const fields = people(lead).map(([label, value]) => ({ type: "mrkdwn", text: `*${label}*\n${escapeSlack(cut(value, 300))}` }));
  const details = cut(lead.details.map(([label, value]) => `*${escapeSlack(label)}:* ${escapeSlack(value)}`).join("\n"), SLACK_BLOCK_MAX);
  const message = escapeSlack(cut(lead.message || EMPTY, SLACK_MESSAGE_MAX));
  const context = [`Mã ${lead.id}`, vnTime(status.when), `Nguồn: ${escapeSlack(sourceLine(lead))}`, EMAIL_STATUS_TEXT[status.email]].join("  ·  ");

  return {
    // `text` là bản dự phòng cho thông báo đẩy và trình đọc màn hình; Slack vẫn đọc nó như mrkdwn nên cũng phải thoát
    text: escapeSlack(`${title} · ${cut(lead.name, 100)}`),
    blocks: [
      { type: "header", text: { type: "plain_text", text: title } },
      ...(status.email === "failed" ? [{ type: "section", text: { type: "mrkdwn", text: ":warning: *Email gửi lỗi. Đây là bản duy nhất của lead này.*" } }] : []),
      { type: "section", fields },
      ...(details ? [{ type: "section", text: { type: "mrkdwn", text: details } }] : []),
      { type: "section", text: { type: "mrkdwn", text: `*Lời nhắn*\n${message}` } },
      { type: "context", elements: [{ type: "mrkdwn", text: cut(context, SLACK_BLOCK_MAX) }] },
    ],
  };
}
