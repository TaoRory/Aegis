import { createHash } from "node:crypto";

import { siteConfig } from "@/config/site";
import { TOOL_IDS, type ToolId } from "@/content/main/tools/hub";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp, isSameOrigin, readJsonObject } from "@/lib/request-guards";
import { buildReportData, readEmail } from "@/lib/tools/report";
import { reportEmail, reportUrl } from "@/lib/tools/report-email";
import { deleteReport, isReportConfigured, saveReport, sendReportEmail, verifyResult } from "@/lib/tools/report-store";

/**
 * Cổng "Gửi báo cáo qua email": khách chủ động xin thì máy chủ mới lưu bản kết quả (30 ngày, trên Upstash) và gửi một liên kết riêng.
 *
 * - KHÔNG tạo lead: không gọi cổng lead, không báo Slack, không ai được giao gọi lại.
 * - Địa chỉ email không được lưu cùng báo cáo và không ghi ra log; chỉ một mã băm ngắn được giữ tạm để giới hạn số lần gửi tới một địa chỉ.
 * - Chỉ báo thành công khi dịch vụ email nhận thư. Gửi lỗi thì xoá bản vừa lưu và báo lỗi.
 * - Không tin dữ liệu của trình duyệt: xem buildReportData (src/lib/tools/report.ts).
 */
type Code = "BAD_REQUEST" | "INVALID_EMAIL" | "RATE_LIMITED" | "NOT_CONFIGURED" | "BAD_REPORT" | "DELIVERY_FAILED";

const MAX_BODY_BYTES = 64_000;
const MIN_ELAPSED_MS = 1_500;
const DAY_MS = 24 * 60 * 60 * 1000;

const STATUS: Record<Code, number> = { BAD_REQUEST: 400, INVALID_EMAIL: 422, RATE_LIMITED: 429, NOT_CONFIGURED: 503, BAD_REPORT: 422, DELIVERY_FAILED: 502 };

const reply = (body: { ok: true } | { ok: false; code: Code }, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const fail = (code: Code, status = STATUS[code]) => reply({ ok: false, code }, status);

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return fail("BAD_REQUEST", 403);

  const read = await readJsonObject(request, MAX_BODY_BYTES);
  if (!read.ok) return fail("BAD_REQUEST", read.status);
  const { body } = read;

  const base = siteConfig.url;
  if (!isReportConfigured() || !base) return fail("NOT_CONFIGURED");

  if (typeof body.website === "string" && body.website.trim()) return fail("BAD_REQUEST");
  const elapsed = typeof body.elapsedMs === "number" ? body.elapsedMs : NaN;
  if (!Number.isFinite(elapsed) || elapsed < MIN_ELAPSED_MS || elapsed > DAY_MS) return fail("BAD_REQUEST");

  const tool = TOOL_IDS.find((id) => id === body.tool) as ToolId | undefined;
  if (!tool) return fail("BAD_REQUEST");
  const lang = body.lang === "en" ? "en" : "vi";

  const email = readEmail(body.email);
  if (!email) return fail("INVALID_EMAIL");

  if (!(await rateLimit(`tool-report:${clientIp(request)}`, 5, 10 * 60 * 1000))) return fail("RATE_LIMITED");
  const emailKey = createHash("sha256").update(email.toLowerCase()).digest("hex").slice(0, 24);
  if (!(await rateLimit(`tool-report-to:${emailKey}`, 4, 60 * 60 * 1000))) return fail("RATE_LIMITED");

  const data = buildReportData(tool, body, verifyResult);
  if (!data) return fail("BAD_REPORT");

  const id = await saveReport({ v: 1, lang, createdAt: new Date().toISOString(), data });
  if (!id) return fail("DELIVERY_FAILED");

  const sent = await sendReportEmail({ to: email, ...reportEmail(lang, tool, reportUrl(base, lang, id)) });
  if (!sent) {
    await deleteReport(id);
    return fail("DELIVERY_FAILED");
  }
  return reply({ ok: true });
}
