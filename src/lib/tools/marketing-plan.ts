/**
 * Công cụ "Kế hoạch Marketing 30 ngày" (đề xuất phễu 2026-12-12, mục B7 và B8): khuôn dữ liệu vào, khuôn kế hoạch và bộ kiểm đầu ra.
 * Thuần logic, không gọi mạng: dùng chung cho trình duyệt, máy chủ và kiểm thử. Phần gọi AI nằm ở src/lib/tools/plan-ai.ts.
 *
 * Kế hoạch do AI soạn CHỈ từ thông tin khách khai. Máy chủ không tin đầu ra của AI:
 * - `readPlan` buộc đúng khuôn (một kênh ưu tiên, đúng ba thử nghiệm, đúng bốn tuần, mỗi việc có người phụ trách và điều kiện hoàn thành);
 * - `planViolations` loại kế hoạch có tỷ lệ phần trăm, số tiền, số lớn, đường dẫn, hoặc tên "Aegis": kế hoạch không được kèm
 *   số liệu thị trường, chuẩn ngành hay lời quảng cáo. Kế hoạch trượt thì công cụ báo lỗi, không dựng bản thay.
 * Đổi khuôn hoặc quy tắc thì đổi PLAN_VERSION và sửa tests/tools-plan.test.ts.
 */
export const PLAN_VERSION = "plan-v1";

/** starting: mới bắt đầu · channels: đã có kênh · team: đã có đội */
export const PLAN_STAGES = ["starting", "channels", "team"] as const;
export type PlanStage = (typeof PLAN_STAGES)[number];

export const planLimits = { brand: 80, industry: 100, market: 120, audience: 300, product: 300, goal: 300, detail: 400, budget: 80 } as const;

export type PlanInput = {
  stage: PlanStage | "";
  brand: string;
  industry: string;
  market: string;
  audience: string;
  product: string;
  /** MỘT mục tiêu ưu tiên, khách xác nhận lại trước khi tạo kế hoạch */
  goal: string;
  /** Ba câu hỏi của nhánh đã chọn (nghĩa của từng câu ở src/content/main/tools/marketing.ts). Để trống = chưa biết */
  details: [string, string, string];
  /** Ngân sách dự kiến, chữ tự do, không bắt buộc */
  budget: string;
};

export type PlanFieldKey = "stage" | "brand" | "industry" | "market" | "audience" | "product" | "goal";
export const PLAN_REQUIRED: readonly PlanFieldKey[] = ["stage", "brand", "industry", "market", "audience", "product", "goal"];

const clean = (value: unknown, max: number) => (typeof value === "string" ? value.trim().replace(/\s+/g, " ").slice(0, max) : "");

export function normalizePlanInput(raw: unknown): PlanInput {
  const source = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const details = Array.isArray(source.details) ? source.details : [];
  return {
    stage: PLAN_STAGES.find((stage) => stage === source.stage) ?? "",
    brand: clean(source.brand, planLimits.brand),
    industry: clean(source.industry, planLimits.industry),
    market: clean(source.market, planLimits.market),
    audience: clean(source.audience, planLimits.audience),
    product: clean(source.product, planLimits.product),
    goal: clean(source.goal, planLimits.goal),
    details: [clean(details[0], planLimits.detail), clean(details[1], planLimits.detail), clean(details[2], planLimits.detail)],
    budget: clean(source.budget, planLimits.budget),
  };
}

/** Các mục bắt buộc còn trống */
export function missingPlanFields(input: PlanInput): PlanFieldKey[] {
  return PLAN_REQUIRED.filter((key) => !input[key]);
}

export type PlanTask = { task: string; owner: string; done: string };

export type MarketingPlan = {
  /** Mục tiêu nhắc lại bằng một câu */
  goal: string;
  channel: { name: string; reason: string };
  /** Đúng ba thử nghiệm */
  experiments: { title: string; action: string; measure: string }[];
  /** Một cách ghi nhận khách quan tâm */
  capture: string;
  /** Đúng bốn tuần */
  weeks: { focus: string; tasks: PlanTask[] }[];
  /** Người hoặc vai trò cần có để làm được kế hoạch */
  resources: string[];
  /** Điều kế hoạch đang giả định vì khách chưa cho biết */
  assumptions: string[];
};

export const PLAN_EXPERIMENTS = 3;
export const PLAN_WEEKS = 4;
const MAX_TASKS = 4;
const MAX_RESOURCES = 5;
const MAX_ASSUMPTIONS = 5;

/** Khuôn JSON giao cho AI (cùng khuôn với `readPlan`) */
export const PLAN_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["goal", "channel", "experiments", "capture", "weeks", "resources", "assumptions"],
  properties: {
    goal: { type: "string", description: "The business's goal restated in one short sentence." },
    channel: {
      type: "object",
      additionalProperties: false,
      required: ["name", "reason"],
      properties: {
        name: { type: "string", description: "The single priority channel, a generic channel type." },
        reason: { type: "string", description: "Why this channel fits, based only on what the business reported." },
      },
    },
    experiments: {
      type: "array",
      description: "Exactly 3 experiments.",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["title", "action", "measure"],
        properties: {
          title: { type: "string" },
          action: { type: "string", description: "What to do." },
          measure: { type: "string", description: "How to check whether it worked, by counting something the business can observe itself." },
        },
      },
    },
    capture: { type: "string", description: "One simple way to record interested customers." },
    weeks: {
      type: "array",
      description: "Exactly 4 weeks, in order.",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["focus", "tasks"],
        properties: {
          focus: { type: "string", description: "The focus of the week in a few words." },
          tasks: {
            type: "array",
            description: "1 to 3 tasks.",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["task", "owner", "done"],
              properties: {
                task: { type: "string" },
                owner: { type: "string", description: "The role responsible, never a person's name." },
                done: { type: "string", description: "The condition that tells the task is finished." },
              },
            },
          },
        },
      },
    },
    resources: { type: "array", description: "2 to 4 roles or people the plan needs.", items: { type: "string" } },
    assumptions: { type: "array", description: "0 to 4 things the plan assumes because the business did not say.", items: { type: "string" } },
  },
} as const;

const line = (value: unknown, max: number): string | null => {
  if (typeof value !== "string") return null;
  const text = value.trim().replace(/\s+/g, " ");
  return text && text.length <= max ? text : null;
};
const object = (value: unknown): Record<string, unknown> | null => (value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null);

/** Đọc một kế hoạch theo đúng khuôn; sai khuôn, thiếu mục hoặc quá dài thì trả null */
export function readPlan(raw: unknown): MarketingPlan | null {
  const source = object(raw);
  if (!source) return null;
  const channel = object(source.channel);
  const goal = line(source.goal, 300);
  const capture = line(source.capture, 500);
  const name = line(channel?.name, 80);
  const reason = line(channel?.reason, 500);
  if (!goal || !capture || !name || !reason) return null;

  if (!Array.isArray(source.experiments) || source.experiments.length !== PLAN_EXPERIMENTS) return null;
  const experiments: MarketingPlan["experiments"] = [];
  for (const item of source.experiments) {
    const entry = object(item);
    const title = line(entry?.title, 160);
    const action = line(entry?.action, 500);
    const measure = line(entry?.measure, 400);
    if (!title || !action || !measure) return null;
    experiments.push({ title, action, measure });
  }

  if (!Array.isArray(source.weeks) || source.weeks.length !== PLAN_WEEKS) return null;
  const weeks: MarketingPlan["weeks"] = [];
  for (const item of source.weeks) {
    const entry = object(item);
    const focus = line(entry?.focus, 200);
    if (!focus || !Array.isArray(entry?.tasks) || entry.tasks.length < 1 || entry.tasks.length > MAX_TASKS) return null;
    const tasks: PlanTask[] = [];
    for (const taskItem of entry.tasks) {
      const taskEntry = object(taskItem);
      const task = line(taskEntry?.task, 400);
      const owner = line(taskEntry?.owner, 100);
      const done = line(taskEntry?.done, 400);
      if (!task || !owner || !done) return null;
      tasks.push({ task, owner, done });
    }
    weeks.push({ focus, tasks });
  }

  const list = (value: unknown, min: number, max: number, length: number): string[] | null => {
    if (!Array.isArray(value) || value.length < min || value.length > max) return null;
    const out: string[] = [];
    for (const item of value) {
      const text = line(item, length);
      if (!text) return null;
      out.push(text);
    }
    return out;
  };
  const resources = list(source.resources, 1, MAX_RESOURCES, 240);
  const assumptions = list(source.assumptions, 0, MAX_ASSUMPTIONS, 400);
  if (!resources || !assumptions) return null;

  return { goal, channel: { name, reason }, experiments, capture, weeks, resources, assumptions };
}

/** Mọi đoạn chữ của một kế hoạch (để kiểm nội dung) */
export function planTexts(plan: MarketingPlan): string[] {
  return [
    plan.goal,
    plan.channel.name,
    plan.channel.reason,
    plan.capture,
    ...plan.experiments.flatMap((item) => [item.title, item.action, item.measure]),
    ...plan.weeks.flatMap((week) => [week.focus, ...week.tasks.flatMap((task) => [task.task, task.owner, task.done])]),
    ...plan.resources,
    ...plan.assumptions,
  ];
}

export type PlanViolation = "percent" | "money" | "big_number" | "link" | "aegis";

const RULES: [PlanViolation, RegExp][] = [
  ["percent", /%|‰|phần trăm|percent/i],
  ["money", /[$€£₫]|\d\s*(đ|đồng|vnd|vnđ|usd|dollars?|triệu|tỷ|tỉ|nghìn|ngàn|million|billion|thousand)(?![\p{L}])/iu],
  // Số từ bốn chữ số trở lên, hoặc có dấu ngăn nghìn: gần như chắc là số liệu hoặc số tiền, không phải số việc trong tuần
  ["big_number", /\d{4,}|\d{1,3}([.,]\d{3})+/],
  ["link", /https?:\/\/|www\./i],
  ["aegis", /aegis/i],
];

/**
 * Các quy tắc nội dung mà kế hoạch vi phạm (rỗng = đạt). Chỗ nào khách đã tự viết trong dữ liệu vào thì không tính:
 * ví dụ khách ghi ngân sách "5 triệu" thì kế hoạch được nhắc lại đúng cụm đó.
 */
export function planViolations(plan: MarketingPlan, input: PlanInput): PlanViolation[] {
  const given = [input.brand, input.industry, input.market, input.audience, input.product, input.goal, input.budget, ...input.details].join(" \n ").toLowerCase();
  const found = new Set<PlanViolation>();
  for (const text of planTexts(plan)) {
    for (const [id, rule] of RULES) {
      const flags = rule.flags.includes("g") ? rule.flags : `${rule.flags}g`;
      for (const match of text.matchAll(new RegExp(rule.source, flags))) {
        // Lấy cả cụm chứa chỗ khớp (tới khoảng trắng hai bên) để so với chữ khách đã nhập
        const start = text.lastIndexOf(" ", match.index) + 1;
        const endSpace = text.indexOf(" ", match.index + match[0].length);
        const phrase = text
          .slice(start, endSpace === -1 ? text.length : endSpace)
          .toLowerCase()
          .replace(/^[("'“]+|[)"'”.,;:!?]+$/g, "");
        if (!phrase || !given.includes(phrase)) found.add(id);
      }
    }
  }
  return [...found];
}

/** Trả lời của cổng POST /api/tools/plan (chữ của từng mã lỗi ở src/content/main/tools/marketing.ts) */
export type PlanApiCode = "BAD_REQUEST" | "VALIDATION" | "RATE_LIMITED" | "DAILY_LIMIT" | "NOT_CONFIGURED" | "AI_FAILED" | "AI_REJECTED";

/** `sig`: chữ ký của máy chủ trên { input, plan }, chỉ có khi tính năng gửi báo cáo qua email đang bật (src/lib/tools/report.ts) */
export type PlanApiResponse = { ok: true; input: PlanInput; plan: MarketingPlan; sig?: string } | { ok: false; code: PlanApiCode };
