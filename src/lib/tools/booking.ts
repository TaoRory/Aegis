import { hubCopy, TOOL_IDS, type ToolId } from "@/content/main/tools/hub";
import { planCopy } from "@/content/main/tools/marketing";
import { seoCopy } from "@/content/main/tools/seo";
import { costCopy } from "@/content/main/tools/team-cost";
import { techCopy } from "@/content/main/tools/technology";
import { contactMessages } from "@/content/contact-copy";
import { validateContactInfo } from "@/lib/contact/schema";
import { fill } from "@/lib/fill";
import type { Lead, LeadSource } from "@/lib/leads/schema";

import { missingPlanFields, normalizePlanInput, type PlanInput } from "./marketing-plan";
import { isSeoCheckId, isSeoDeepId, SEO_DEEP_IDS, SEO_VERSION, type SeoCheckId, type SeoDeepId } from "./seo/score";
import { COST_SCOPE_IDS, type CostScope } from "./team-cost";
import { estimateHours, scoreTech, taskHours, TECH_MAX_TASKS, TECH_QUESTION_IDS, TECH_VERSION, type TechAnswer, type TechAnswers, type TechTask } from "./technology";

/**
 * Yêu cầu đặt lịch tư vấn sau khi dùng một công cụ miễn phí. Đi qua cổng lead chung (src/app/api/contact/route.ts, `kind: "tool"`),
 * cùng một kiểu `Lead` với các form khác. Website chỉ báo "đã nhận yêu cầu": lịch hẹn do đội Aegis xác nhận sau.
 *
 * Thuần logic, dùng chung cho trình duyệt và máy chủ. Máy chủ không tin dữ liệu của trình duyệt:
 * - Kiểm tra công nghệ: máy chủ tự chấm lại điểm từ câu trả lời bằng `scoreTech`.
 * - Kiểm tra website: điểm và phát hiện do trình duyệt gửi kèm (máy chủ không lưu kết quả), được lọc và ghi rõ nguồn trong tin.
 * - Chi phí đội Marketing: chỉ khối lượng công việc được gửi; các con số chi phí khách nhập không rời trình duyệt.
 * - Kế hoạch Marketing: chỉ thông tin khách đã nhập được gửi; bản kế hoạch do AI soạn không gửi kèm.
 * Tin gửi cho đội Aegis viết bằng tiếng Việt, bất kể khách dùng ngôn ngữ nào.
 */
export const bookingLimits = { slot: 200, need: 1500, industry: 100, taskName: 80, url: 2000 } as const;

/** `focus`: phân tích chuyên sâu khách chọn từ khối mời ở trang kết quả (nếu có) */
export type BookingSeo = { url: string; score: number | null; coverage: number | null; findings: SeoCheckId[]; focus: SeoDeepId[] };

export type BookingTech = {
  industry: string;
  /** Vị trí trong danh sách lựa chọn (src/content/main/tools/technology.ts); null = chưa chọn */
  size: number | null;
  goal: number | null;
  answers: TechAnswers;
  tasks: TechTask[];
  reviewHours: number;
};

export type BookingInput = {
  tool: ToolId | "";
  name: string;
  contact: string;
  company: string;
  /** Khung giờ mong muốn, chữ tự do */
  slot: string;
  need: string;
  /** Múi giờ của trình duyệt (tên IANA), để đội Aegis đọc đúng khung giờ */
  timezone: string;
  seo: BookingSeo | null;
  tech: BookingTech | null;
  /** Khối lượng công việc mỗi tháng của bảng tính chi phí (không kèm chi phí) */
  cost: { scope: CostScope } | null;
  plan: PlanInput | null;
};

export type BookingErrorKey = "tool" | "name" | "contact" | "company" | "slot" | "need";
export type BookingErrors = Partial<Record<BookingErrorKey, string>>;

const text = (value: unknown, max: number) => (typeof value === "string" ? value.trim().replace(/\s+/g, " ").slice(0, max) : "");
const record = (value: unknown): Record<string, unknown> => (value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {});
/** Số trong khoảng [min, max]; ngoài khoảng hoặc không phải số thì trả `fallback` */
function num<T>(value: unknown, min: number, max: number, fallback: T): number | T {
  const n = typeof value === "number" ? value : typeof value === "string" && value.trim() ? Number(value) : NaN;
  return Number.isFinite(n) && n >= min && n <= max ? n : fallback;
}
const TIMEZONE = /^[A-Za-z_]+(\/[A-Za-z0-9_+-]+){0,2}$/;

function readAnswers(raw: unknown): TechAnswers {
  const source = record(raw);
  const answers: TechAnswers = {};
  for (const id of TECH_QUESTION_IDS) {
    const value = source[id];
    if (value === 0 || value === 1 || value === 2 || value === "unknown" || value === "na") answers[id] = value as TechAnswer;
  }
  return answers;
}

function readTasks(raw: unknown): TechTask[] {
  if (!Array.isArray(raw)) return [];
  const tasks: TechTask[] = [];
  for (const item of raw.slice(0, TECH_MAX_TASKS)) {
    const task = record(item);
    const next: TechTask = {
      name: text(task.name, bookingLimits.taskName),
      minutes: num(task.minutes, 0, 100_000, 0),
      times: num(task.times, 0, 100_000, 0),
      people: num(task.people, 0, 100_000, 0),
      ratio: num(task.ratio, 0, 100, null),
    };
    if (taskHours(next) > 0) tasks.push(next);
  }
  return tasks;
}

function readScope(raw: unknown): CostScope {
  const source = record(raw);
  const scope: CostScope = {};
  for (const id of COST_SCOPE_IDS) {
    const row = record(source[id]);
    const qty = num(row.qty, 0, 1_000_000, 0);
    if (qty > 0) scope[id] = { qty, inhouse: row.inhouse === true, outsource: row.outsource === true };
  }
  return scope;
}

export function normalizeBooking(raw: Record<string, unknown>): BookingInput {
  const tool = TOOL_IDS.find((id) => id === raw.tool) ?? "";
  const seo = record(raw.seo);
  const tech = record(raw.tech);
  const timezone = typeof raw.timezone === "string" && raw.timezone.length <= 64 && TIMEZONE.test(raw.timezone) ? raw.timezone : "";
  return {
    tool,
    name: text(raw.name, 400),
    contact: typeof raw.contact === "string" ? raw.contact.trim().slice(0, 400) : "",
    company: text(raw.company, 400),
    slot: text(raw.slot, bookingLimits.slot + 1),
    need: typeof raw.need === "string" ? raw.need.trim().slice(0, bookingLimits.need + 1) : "",
    timezone,
    seo:
      tool === "seo"
        ? {
            url: text(seo.url, bookingLimits.url),
            score: num(seo.score, 0, 100, null),
            coverage: num(seo.coverage, 0, 1, null),
            findings: (Array.isArray(seo.findings) ? seo.findings : []).filter((id): id is SeoCheckId => typeof id === "string" && isSeoCheckId(id)).slice(0, 8),
            focus: SEO_DEEP_IDS.filter((id) => Array.isArray(seo.focus) && seo.focus.some((item) => isSeoDeepId(item) && item === id)),
          }
        : null,
    tech:
      tool === "tech"
        ? {
            industry: text(tech.industry, bookingLimits.industry),
            size: num(tech.size, 0, techCopy.vi.context.sizes.length - 1, null),
            goal: num(tech.goal, 0, techCopy.vi.context.goals.length - 1, null),
            answers: readAnswers(tech.answers),
            tasks: readTasks(tech.tasks),
            reviewHours: num(tech.reviewHours, 0, 10_000, 0),
          }
        : null,
    cost: tool === "cost" ? { scope: readScope(record(raw.cost).scope) } : null,
    plan: tool === "plan" ? normalizePlanInput(raw.plan) : null,
  };
}

export function validateBooking(input: BookingInput, lang: "vi" | "en" = "vi"): BookingErrors {
  const m = contactMessages[lang];
  const errors: BookingErrors = {};
  if (!input.tool) errors.tool = m.invalidChoice;
  if (input.slot.length > bookingLimits.slot) errors.slot = fill(m.maxChars, { n: bookingLimits.slot });
  if (input.need.length > bookingLimits.need) errors.need = fill(m.maxChars, { n: bookingLimits.need });
  return { ...errors, ...validateContactInfo(input, lang) };
}

const percent = (value: number) => `${Math.round(value * 100)}%`;
const hours = (value: number) => `${String(value).replace(".", ",")} giờ`;

function seoDetails(seo: BookingSeo): [string, string][] {
  const names = seo.findings.map((id) => seoCopy.vi.checks[id].name);
  return [
    ["Trang đã kiểm tra", seo.url || "(không rõ)"],
    ["Điểm", seo.score === null ? "Không chấm điểm" : `${Math.round(seo.score)}/100${seo.coverage === null ? "" : ` · độ phủ ${percent(seo.coverage)}`}`],
    ["Phát hiện chính", names.join(" · ") || "(không có)"],
    ...(seo.focus.length ? ([["Muốn phân tích thêm", seo.focus.map((id) => seoCopy.vi.deep.items[id].title).join(" · ")]] as [string, string][]) : []),
    ["Nguồn số liệu", `Theo kết quả đã hiển thị cho khách (${SEO_VERSION}); máy chủ không lưu kết quả kiểm tra`],
  ];
}

function techDetails(tech: BookingTech): [string, string][] {
  const t = techCopy.vi;
  const score = scoreTech(tech.answers);
  const time = estimateHours(tech.tasks, tech.reviewHours);
  const rows: [string, string][] = [
    ["Điểm sẵn sàng", score.score === null ? `Chưa đủ dữ liệu để chấm (độ phủ ${percent(score.coverage)})` : `${score.score}/100 · độ phủ ${percent(score.coverage)} (${TECH_VERSION})`],
  ];
  if (tech.industry) rows.push(["Ngành", tech.industry]);
  if (tech.size !== null) rows.push(["Quy mô", `${t.context.sizes[tech.size]} người`]);
  if (tech.goal !== null) rows.push(["Muốn cải thiện", t.context.goals[tech.goal]]);
  tech.tasks.forEach((task, index) => {
    const ratio = task.ratio === null ? "chưa ước tính phần tự động" : `tự động ${task.ratio}%`;
    rows.push([`Việc lặp lại ${index + 1}`, `${task.name || "(không tên)"}: ${task.minutes} phút × ${task.times} lần × ${task.people} người = ${hours(Math.round(taskHours(task) * 10) / 10)}/tháng, ${ratio}`]);
  });
  if (time.current > 0) {
    const saved = time.saved === null ? "chưa ước tính được phần tiết kiệm" : `tiết kiệm ${hours(time.saved)} (đã trừ ${hours(time.review)} kiểm tra lại)`;
    rows.push(["Thời gian mỗi tháng", `hiện tại ${hours(time.current)} · ${saved}`]);
  }
  for (const id of TECH_QUESTION_IDS) {
    const answer = tech.answers[id];
    const question = t.questions[id];
    rows.push([question.short, question.options.find((option) => option.value === answer)?.label ?? "(chưa trả lời)"]);
  }
  rows.push(["Nguồn số liệu", "Khách tự khai; điểm do máy chủ chấm lại từ câu trả lời"]);
  return rows;
}

function costDetails(scope: CostScope): [string, string][] {
  const t = costCopy.vi;
  const rows = COST_SCOPE_IDS.flatMap((id): [string, string][] => {
    const row = scope[id];
    if (!row) return [];
    const who = row.inhouse && row.outsource ? t.result.covered.both : row.inhouse ? t.result.covered.inhouse : row.outsource ? t.result.covered.outsource : t.result.covered.neither;
    return [[t.scope.items[id], `${String(row.qty).replace(".", ",")} mỗi tháng · ${who}`]];
  });
  return [...(rows.length ? rows : ([["Khối lượng", "(khách chưa nhập khối lượng)"]] as [string, string][])), ["Nguồn số liệu", "Khách tự khai; các con số chi phí khách nhập không được gửi kèm"]];
}

function planDetails(plan: PlanInput): [string, string][] {
  const t = planCopy.vi;
  const rows: [string, string][] = [];
  if (plan.stage) rows.push(["Giai đoạn", t.stage.options[plan.stage].label]);
  for (const key of ["brand", "industry", "market", "audience", "product", "goal"] as const) {
    if (plan[key]) rows.push([t.fields[key].label, plan[key]]);
  }
  if (plan.stage) {
    t.details[plan.stage].forEach((question, index) => {
      if (plan.details[index]) rows.push([question.label, plan.details[index]]);
    });
  }
  if (plan.budget) rows.push(["Ngân sách dự kiến", plan.budget]);
  rows.push(["Nguồn số liệu", `Khách tự khai (${missingPlanFields(plan).length ? "chưa đủ mục bắt buộc" : "đủ mục bắt buộc"}); bản kế hoạch do AI soạn không gửi kèm`]);
  return rows;
}

/** Việc khách yêu cầu, ghi ở đầu tin và ở tiêu đề email */
export function bookingAsk(tool: ToolId | ""): string {
  return tool === "cost" ? "Báo giá theo khối lượng" : "Đặt lịch tư vấn";
}

/** Yêu cầu đặt lịch từ một công cụ → Lead (gọi sau khi `validateBooking` không còn lỗi) */
export function toolToLead(input: BookingInput, meta: { id: string; lang: "vi" | "en"; source: LeadSource }): Lead {
  const tool = input.tool || "seo";
  const details: [string, string][] = [
    ["Yêu cầu", tool === "cost" ? "Báo giá theo khối lượng (chưa báo giá)" : "Đặt lịch tư vấn (chưa xác nhận lịch)"],
    ...(input.slot ? ([["Khung giờ mong muốn", input.timezone ? `${input.slot} (múi giờ ${input.timezone})` : input.slot]] as [string, string][]) : []),
    ...(tool === "seo" && input.seo ? seoDetails(input.seo) : []),
    ...(tool === "tech" && input.tech ? techDetails(input.tech) : []),
    ...(tool === "cost" && input.cost ? costDetails(input.cost.scope) : []),
    ...(tool === "plan" && input.plan ? planDetails(input.plan) : []),
  ];
  return {
    id: meta.id,
    kind: "tool",
    lang: meta.lang,
    topic: hubCopy.vi.tools[tool].name,
    details,
    message: input.need,
    name: input.name,
    contact: input.contact,
    company: input.company,
    source: meta.source,
  };
}
