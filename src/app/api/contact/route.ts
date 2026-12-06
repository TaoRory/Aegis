import { createHash } from "node:crypto";

import { after } from "next/server";

import { normalizeContact, validateContact, type ContactResponse } from "@/lib/contact/schema";
import { deliverLead, isLeadDeliveryConfigured } from "@/lib/leads/deliver";
import { leadId, leadSource, legacyTimeline, legacyToLead } from "@/lib/leads/schema";
import { rateLimit } from "@/lib/rate-limit";

const MAX_BODY_BYTES = 16_000;
/** Người thật cần ít nhất vài giây để điền form */
const MIN_FILL_MS = 3_000;
const MAX_FILL_MS = 24 * 60 * 60 * 1000;

function reply(body: ContactResponse, status: number) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

function clientIp(request: Request) {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}

/** Chỉ nhận yêu cầu từ chính website (khi trình duyệt gửi kèm Origin) */
function isSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  const host =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? new URL(request.url).host;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return reply({ ok: false, code: "BAD_REQUEST" }, 403);
  }

  if (!request.headers.get("content-type")?.includes("application/json")) {
    return reply({ ok: false, code: "BAD_REQUEST" }, 415);
  }

  const declared = Number(request.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) {
    return reply({ ok: false, code: "BAD_REQUEST" }, 413);
  }

  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) {
    return reply({ ok: false, code: "BAD_REQUEST" }, 413);
  }

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error();
    body = parsed as Record<string, unknown>;
  } catch {
    return reply({ ok: false, code: "BAD_REQUEST" }, 400);
  }

  // Chống spam: trường ẩn phải rỗng, thời gian điền form phải hợp lý
  // Thời gian điền do trình duyệt tự đo bằng đồng hồ đơn điệu (không phụ thuộc đồng hồ máy khách bị lệch)
  const elapsed = Number(body.elapsedMs);
  if (body.website || !Number.isFinite(elapsed) || elapsed < MIN_FILL_MS || elapsed > MAX_FILL_MS) {
    return reply({ ok: false, code: "SPAM" }, 400);
  }

  if (!(await rateLimit(`contact:${clientIp(request)}`, 5, 10 * 60 * 1000))) {
    return reply({ ok: false, code: "RATE_LIMITED" }, 429);
  }

  // Ngôn ngữ chỉ dùng cho chữ của thông báo lỗi; dữ liệu và email gửi cho Aegis vẫn theo bản tiếng Việt
  const lang = body.lang === "en" ? "en" : "vi";
  const input = normalizeContact(body);
  const errors = validateContact(input, lang);
  if (Object.keys(errors).length > 0) {
    return reply({ ok: false, code: "VALIDATION", errors }, 422);
  }

  if (!isLeadDeliveryConfigured()) {
    return reply({ ok: false, code: "NOT_CONFIGURED" }, 503);
  }

  // Cùng một liên hệ gửi dồn dập từ nhiều địa chỉ IP: giới hạn theo dấu băm của liên hệ (không lưu nội dung liên hệ)
  const contactKey = createHash("sha256").update(input.contact.toLowerCase()).digest("hex").slice(0, 32);
  if (!(await rateLimit(`contact-to:${contactKey}`, 5, 60 * 60 * 1000))) {
    return reply({ ok: false, code: "RATE_LIMITED" }, 429);
  }

  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const lead = legacyToLead(input, { id: leadId(body.id), lang, source: leadSource(request.headers.get("referer"), host) });
  // Nơi nhận phụ được gửi sau khi đã trả lời khách (after), khách không phải chờ
  const result = await deliverLead(lead, after, { subjectTail: legacyTimeline(input) });
  if (!result.ok) {
    return reply({ ok: false, code: result.code }, result.code === "NOT_CONFIGURED" ? 503 : 502);
  }

  return reply({ ok: true }, 200);
}
