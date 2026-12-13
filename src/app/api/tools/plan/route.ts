import { rateLimit, sharedCount } from "@/lib/rate-limit";
import { clientIp, isSameOrigin, readJsonObject } from "@/lib/request-guards";
import { missingPlanFields, normalizePlanInput, type PlanApiCode, type PlanApiResponse } from "@/lib/tools/marketing-plan";
import { draftPlan, isPlanToolConfigured, planDailyLimit } from "@/lib/tools/plan-ai";
import { signResult } from "@/lib/tools/report-store";

/**
 * Cổng của công cụ "Kế hoạch Marketing 30 ngày": nhận thông tin khách khai, nhờ AI soạn kế hoạch theo khuôn, kiểm lại rồi mới trả.
 *
 * - Không lưu gì: kế hoạch trả thẳng về trình duyệt của khách. Xem kế hoạch không cần để lại thông tin liên hệ.
 * - Mỗi lượt gọi AI tốn phí, nên có ba lớp chặn: ô bẫy và thời gian điền tối thiểu (chặn máy gửi tự động), giới hạn theo IP,
 *   và trần số lượt mỗi ngày của cả website đếm trên kho chung. Kho đếm lỗi thì từ chối, không chạy "tạm".
 * - AI lỗi hoặc kế hoạch không qua bước kiểm thì báo mã lỗi; không dựng kế hoạch thay.
 */
export const maxDuration = 120;

const MAX_BODY_BYTES = 8_000;
const MIN_ELAPSED_MS = 2_000;
const DAY_MS = 24 * 60 * 60 * 1000;

const STATUS: Record<PlanApiCode, number> = {
  BAD_REQUEST: 400,
  VALIDATION: 422,
  RATE_LIMITED: 429,
  DAILY_LIMIT: 429,
  NOT_CONFIGURED: 503,
  AI_FAILED: 502,
  AI_REJECTED: 502,
};

function reply(body: PlanApiResponse, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

const fail = (code: PlanApiCode, status = STATUS[code]) => reply({ ok: false, code }, status);

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return fail("BAD_REQUEST", 403);

  const read = await readJsonObject(request, MAX_BODY_BYTES);
  if (!read.ok) return fail("BAD_REQUEST", read.status);
  const { body } = read;

  if (!isPlanToolConfigured()) return fail("NOT_CONFIGURED");

  // Ô bẫy có chữ hoặc gửi quá nhanh: gần như chắc là máy gửi tự động
  if (typeof body.website === "string" && body.website.trim()) return fail("BAD_REQUEST");
  const elapsed = typeof body.elapsedMs === "number" ? body.elapsedMs : NaN;
  if (!Number.isFinite(elapsed) || elapsed < MIN_ELAPSED_MS || elapsed > DAY_MS) return fail("BAD_REQUEST");

  const lang = body.lang === "en" ? "en" : "vi";
  const input = normalizePlanInput(body.input);
  if (missingPlanFields(input).length > 0) return fail("VALIDATION");

  const ip = clientIp(request);
  if (!(await rateLimit(`tool-plan:${ip}`, 3, 10 * 60 * 1000))) return fail("RATE_LIMITED");
  if (!(await rateLimit(`tool-plan-day:${ip}`, 8, DAY_MS))) return fail("RATE_LIMITED");

  // Trần của cả website trong một ngày (theo giờ UTC). Đếm trước khi gọi AI: lượt lỗi vẫn tính, để chi phí không vượt trần.
  const used = await sharedCount(`tool-plan-all:${new Date().toISOString().slice(0, 10)}`, 26 * 60 * 60 * 1000);
  if (used === null) return fail("NOT_CONFIGURED");
  if (used > planDailyLimit()) return fail("DAILY_LIMIT");

  const drafted = await draftPlan(input, lang);
  if (!drafted.ok) return fail(drafted.code);

  const sig = signResult("plan", { input, plan: drafted.plan });
  return reply({ ok: true, input, plan: drafted.plan, ...(sig ? { sig } : {}) });
}
