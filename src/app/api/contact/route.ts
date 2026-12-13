import { createHash } from "node:crypto";

import { after } from "next/server";

import { normalizeContact, validateContact, type ContactErrors, type ContactResponse } from "@/lib/contact/schema";
import { deliverLead, isLeadDeliveryConfigured } from "@/lib/leads/deliver";
import { leadId, leadSource, legacyTimeline, legacyToLead, type Lead } from "@/lib/leads/schema";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp, isSameOrigin, readJsonObject } from "@/lib/request-guards";
import { bookingAsk, normalizeBooking, toolToLead, validateBooking, type BookingErrors } from "@/lib/tools/booking";

const MAX_BODY_BYTES = 16_000;
/** Người thật cần ít nhất vài giây để điền form */
const MIN_FILL_MS = 3_000;
const MAX_FILL_MS = 24 * 60 * 60 * 1000;

type Failure = Extract<ContactResponse, { ok: false }>;

function reply(body: { ok: true } | (Omit<Failure, "errors"> & { errors?: ContactErrors | BookingErrors }), status: number) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

/**
 * MỘT cổng cho mọi form để lại thông tin của website:
 * - form nhận tư vấn từng bước (mặc định);
 * - `kind: "tool"`: yêu cầu đặt lịch (hoặc báo giá theo khối lượng) sau khi dùng một công cụ miễn phí (src/lib/tools/booking.ts).
 * Cả hai dùng chung chống spam, giới hạn tần suất và quy tắc gửi (không báo thành công giả).
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return reply({ ok: false, code: "BAD_REQUEST" }, 403);
  }

  const read = await readJsonObject(request, MAX_BODY_BYTES);
  if (!read.ok) {
    return reply({ ok: false, code: "BAD_REQUEST" }, read.status);
  }
  const body = read.body;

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
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const meta = { id: leadId(body.id), lang, source: leadSource(request.headers.get("referer"), host) } as const;

  let errors: ContactErrors | BookingErrors;
  let contact: string;
  let build: () => { lead: Lead; subjectTail?: string };
  if (body.kind === "tool") {
    const booking = normalizeBooking(body);
    errors = validateBooking(booking, lang);
    contact = booking.contact;
    build = () => ({ lead: toolToLead(booking, meta), subjectTail: bookingAsk(booking.tool) });
  } else {
    const input = normalizeContact(body);
    errors = validateContact(input, lang);
    contact = input.contact;
    build = () => ({ lead: legacyToLead(input, meta), subjectTail: legacyTimeline(input) });
  }

  if (Object.keys(errors).length > 0) {
    return reply({ ok: false, code: "VALIDATION", errors }, 422);
  }

  if (!isLeadDeliveryConfigured()) {
    return reply({ ok: false, code: "NOT_CONFIGURED" }, 503);
  }

  // Cùng một liên hệ gửi dồn dập từ nhiều địa chỉ IP: giới hạn theo dấu băm của liên hệ (không lưu nội dung liên hệ)
  const contactKey = createHash("sha256").update(contact.toLowerCase()).digest("hex").slice(0, 32);
  if (!(await rateLimit(`contact-to:${contactKey}`, 5, 60 * 60 * 1000))) {
    return reply({ ok: false, code: "RATE_LIMITED" }, 429);
  }

  const { lead, subjectTail } = build();
  // Nơi nhận phụ được gửi sau khi đã trả lời khách (after), khách không phải chờ
  const result = await deliverLead(lead, after, { subjectTail });
  if (!result.ok) {
    return reply({ ok: false, code: result.code }, result.code === "NOT_CONFIGURED" ? 503 : 502);
  }

  return reply({ ok: true }, 200);
}
