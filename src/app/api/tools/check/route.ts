import { rateLimit } from "@/lib/rate-limit";
import { clientIp, isSameOrigin, readJsonObject } from "@/lib/request-guards";
import type { ToolCheckCode, ToolCheckResponse } from "@/lib/tools/check";
import { signResult } from "@/lib/tools/report-store";
import { callSeoTool, isSeoToolConfigured, type SeoToolFailure } from "@/lib/tools/seo/client";
import { summarizeSeo } from "@/lib/tools/seo/score";
import { normalizeTargetUrl } from "@/lib/tools/seo/url";

/**
 * Cổng chạy công cụ miễn phí cần máy chủ. Hiện có một công cụ: "seo" (kiểm tra một trang, gọi công cụ SEO của Aegis trên VPS).
 * "Kiểm tra công nghệ" chấm ngay trên trình duyệt bằng hàm thuần (src/lib/tools/technology.ts) nên không đi qua đây.
 *
 * - Không lưu gì: kết quả trả thẳng về trình duyệt của khách. Xem kết quả không cần để lại thông tin liên hệ.
 *   (Bản lưu 30 ngày chỉ được tạo khi khách tự xin gửi báo cáo qua email, ở cổng /api/tools/report.)
 * - Chỉ trả bản tóm tắt công khai (summarizeSeo), không trả dữ liệu thô của công cụ.
 * - Công cụ lỗi hoặc quá giờ thì báo mã lỗi; không dựng kết quả thay.
 * - Giới hạn tần suất theo IP và theo tên miền đích, để không ai dùng cổng này dội yêu cầu vào website của người khác.
 */
const MAX_BODY_BYTES = 4_000;
/** Công cụ SEO cần tới khoảng một phút khi đo tốc độ (client chờ 60 giây) */
export const maxDuration = 90;

const STATUS: Record<ToolCheckCode, number> = {
  BAD_REQUEST: 400,
  INVALID_URL: 422,
  FORBIDDEN_TARGET: 422,
  RATE_LIMITED: 429,
  NOT_CONFIGURED: 503,
  BUSY: 503,
  UPSTREAM: 502,
};

function reply(body: ToolCheckResponse, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

const fail = (code: ToolCheckCode | SeoToolFailure, status = STATUS[code]) => reply({ ok: false, code }, status);

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return fail("BAD_REQUEST", 403);

  const read = await readJsonObject(request, MAX_BODY_BYTES);
  if (!read.ok) return fail("BAD_REQUEST", read.status);
  if (read.body.tool !== "seo") return fail("BAD_REQUEST");

  if (!isSeoToolConfigured()) return fail("NOT_CONFIGURED");

  const target = normalizeTargetUrl(read.body.url);
  if (!target.ok) return fail("INVALID_URL");

  if (!(await rateLimit(`tool-seo:${clientIp(request)}`, 6, 10 * 60 * 1000))) return fail("RATE_LIMITED");
  if (!(await rateLimit(`tool-seo-host:${target.host}`, 12, 60 * 60 * 1000))) return fail("RATE_LIMITED");

  const checked = await callSeoTool(target.url);
  if (!checked.ok) return fail(checked.code);

  const summary = summarizeSeo(checked.result);
  // Chữ ký chỉ có khi tính năng gửi báo cáo qua email đang bật: máy chủ chỉ nhận lưu đúng bản tóm tắt nó đã cấp
  const sig = signResult("seo", summary);
  return reply({ ok: true, summary, ...(sig ? { sig } : {}) });
}
