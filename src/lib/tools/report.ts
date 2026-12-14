import type { ToolId } from "@/content/main/tools/hub";

import { normalizeBooking, type BookingTech } from "./booking";
import { missingPlanFields, normalizePlanInput, readPlan, type MarketingPlan, type PlanInput } from "./marketing-plan";
import { SEO_VERSION, type SeoSummary } from "./seo/score";
import { compareTeamCost, normalizeCostInput, type CostInput } from "./team-cost";
import { TECH_QUESTION_IDS } from "./technology";

/**
 * Báo cáo khách tự xin qua email (đề xuất phễu 2026-12-12, mục B10 "Nhận báo cáo"). Thuần logic; phần lưu và gửi ở report-store.ts.
 *
 * - Chỉ lưu khi khách chủ động yêu cầu. Bản lưu có thời hạn (REPORT_TTL_DAYS), mở bằng một liên kết riêng khó đoán.
 * - Xin báo cáo KHÔNG tạo lead: không ai được giao gọi lại, email không vào danh sách nhận tin và không được lưu cùng báo cáo.
 * - Máy chủ không tin dữ liệu của trình duyệt:
 *   · kết quả do máy chủ làm ra (Kiểm tra website, Kế hoạch Marketing) phải kèm đúng chữ ký máy chủ đã cấp lúc trả kết quả;
 *   · kết quả tính trên trình duyệt (Kiểm tra công nghệ, Chi phí đội Marketing) chỉ lưu dữ liệu vào đã lọc, trang báo cáo tự tính lại.
 */
export const REPORT_TTL_DAYS = 30;
export const REPORT_TTL_SECONDS = REPORT_TTL_DAYS * 24 * 60 * 60;

export type ReportData =
  | { tool: "seo"; summary: SeoSummary }
  | { tool: "tech"; tech: BookingTech }
  | { tool: "cost"; cost: CostInput }
  | { tool: "plan"; input: PlanInput; plan: MarketingPlan };

export type StoredReport = { v: 1; lang: "vi" | "en"; createdAt: string; data: ReportData };

/** Mã báo cáo: 24 ký tự base64url (144 bit ngẫu nhiên) */
export const isReportId = (value: unknown): value is string => typeof value === "string" && /^[A-Za-z0-9_-]{24}$/.test(value);

const EMAIL = /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]{2,}$/;

/** Địa chỉ email hợp lệ đã cắt khoảng trắng, hoặc null */
export function readEmail(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const email = value.trim();
  return email.length <= 254 && EMAIL.test(email) ? email : null;
}

const object = (value: unknown): Record<string, unknown> => (value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {});

/**
 * Dựng dữ liệu báo cáo từ thân yêu cầu. Trả null khi không có gì đáng lưu hoặc chữ ký không khớp.
 * @param verify kiểm chữ ký máy chủ trên một kết quả (report-store.ts); kiểm thử truyền hàm giả
 */
export function buildReportData(tool: ToolId | "", body: Record<string, unknown>, verify: (tool: ToolId, payload: unknown, sig: unknown) => boolean): ReportData | null {
  if (tool === "seo") {
    const seo = object(body.seo);
    if (!seo.summary || !verify("seo", seo.summary, seo.sig)) return null;
    return { tool, summary: seo.summary as SeoSummary };
  }
  if (tool === "plan") {
    const sent = object(body.plan);
    const payload = { input: sent.input, plan: sent.plan };
    if (!verify("plan", payload, sent.sig)) return null;
    const input = normalizePlanInput(sent.input);
    const plan = readPlan(sent.plan);
    if (!plan || missingPlanFields(input).length > 0) return null;
    return { tool, input, plan };
  }
  if (tool === "tech") {
    const tech = normalizeBooking({ tool: "tech", tech: body.tech }).tech;
    if (!tech || !TECH_QUESTION_IDS.some((id) => tech.answers[id] !== undefined)) return null;
    return { tool, tech };
  }
  if (tool === "cost") {
    const cost = normalizeCostInput(body.cost);
    const result = compareTeamCost(cost);
    if (result.inhouse.total === 0 && result.outsource.total === 0) return null;
    return { tool, cost };
  }
  return null;
}

/** Đọc lại một bản báo cáo từ kho lưu (dữ liệu do chính máy chủ ghi; vẫn kiểm khung ngoài để bản hỏng không làm vỡ trang) */
export function readStoredReport(raw: unknown): StoredReport | null {
  const source = object(raw);
  const data = object(source.data);
  if (source.v !== 1 || (source.lang !== "vi" && source.lang !== "en") || typeof source.createdAt !== "string") return null;
  const ok =
    // Bản tóm tắt theo cách chấm cũ không hiển thị được bằng giao diện hiện tại: coi như không mở được
    (data.tool === "seo" && typeof data.summary === "object" && data.summary !== null && (data.summary as { version?: unknown }).version === SEO_VERSION) ||
    (data.tool === "tech" && typeof data.tech === "object" && data.tech !== null) ||
    (data.tool === "cost" && typeof data.cost === "object" && data.cost !== null) ||
    (data.tool === "plan" && typeof data.input === "object" && data.input !== null && readPlan(data.plan) !== null);
  return ok ? (source as unknown as StoredReport) : null;
}
