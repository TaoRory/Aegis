import { commonQuestions, questionsFor, serviceShortLabel, serviceTitle } from "@/content/contact-flow";
import { answerLabels, type ContactInput } from "@/lib/contact/schema";

/**
 * Lead: một lần khách để lại thông tin qua website. MỘT kiểu dữ liệu cho mọi form:
 * - "consultation": form nhận tư vấn (form từng bước);
 * - "seminar": đăng ký seminar hoặc đăng ký quan tâm;
 * - "workflow": yêu cầu tuỳ chỉnh một template n8n;
 * - "tool": yêu cầu đặt lịch tư vấn sau khi dùng một công cụ miễn phí (src/lib/tools/booking.ts).
 *
 * Lead đã ở dạng "sẵn để đọc": `topic` và `details` là chữ tiếng Việt cho người của Aegis đọc trong email và Slack,
 * nên phần gửi tin không cần biết câu hỏi của từng form. File này thuần logic (không gọi mạng) để kiểm thử được.
 */
export type LeadKind = "consultation" | "seminar" | "workflow" | "tool";

export interface LeadSource {
  /** Trang khách đang đứng lúc gửi (chỉ đường dẫn, không có tên miền) */
  path: string;
  /** Tham số utm_* trên địa chỉ lúc gửi */
  utm: Record<string, string>;
}

export interface Lead {
  id: string;
  kind: LeadKind;
  lang: "vi" | "en";
  /** Một dòng nói lead này về việc gì: tên sản phẩm, hạng mục, buổi seminar, template */
  topic: string;
  /** Các dòng "nhãn → giá trị" theo thứ tự hiển thị (câu trả lời, bậc, mốc thời gian…) */
  details: [label: string, value: string][];
  message: string;
  name: string;
  /** Email hoặc số điện thoại / Zalo */
  contact: string;
  company: string;
  source: LeadSource;
}

export const LEAD_KIND_LABEL: Record<LeadKind, string> = {
  consultation: "Tư vấn",
  seminar: "Seminar",
  workflow: "Template n8n",
  tool: "Công cụ miễn phí",
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Mã lead: dùng mã do trình duyệt tạo nếu đúng dạng UUID (gửi lại sẽ trùng mã, dễ nhận ra bản lặp), không thì tạo mới */
export function leadId(candidate?: unknown): string {
  return typeof candidate === "string" && UUID.test(candidate) ? candidate.toLowerCase() : crypto.randomUUID();
}

const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"] as const;

/**
 * Nguồn của lead, suy từ header Referer của chính yêu cầu gửi form (trình duyệt tự gắn, form không phải gửi thêm gì).
 * Chỉ nhận khi Referer cùng tên miền với website; còn lại coi như không rõ.
 */
export function leadSource(referer: string | null, host: string | null): LeadSource {
  const unknown: LeadSource = { path: "", utm: {} };
  if (!referer || !host) return unknown;
  let url: URL;
  try {
    url = new URL(referer);
  } catch {
    return unknown;
  }
  if (url.host !== host) return unknown;
  const utm: Record<string, string> = {};
  for (const key of UTM_KEYS) {
    const value = url.searchParams.get(key)?.trim();
    if (value) utm[key] = value.slice(0, 100);
  }
  return { path: url.pathname.slice(0, 200), utm };
}

/** Form từng bước kiểu cũ (dùng ở website chính hiện tại, /demo1, /demo2, Factory, Studio) → Lead */
export function legacyToLead(input: ContactInput, meta: { id: string; lang: "vi" | "en"; source: LeadSource }): Lead {
  const details: [string, string][] = [
    ["Hạng mục", serviceTitle(input.service)],
    ...questionsFor(input.service).map((question): [string, string] => [question.title, answerLabels(question, input).join(" · ") || "(bỏ qua)"]),
  ];
  return {
    id: meta.id,
    kind: "consultation",
    lang: meta.lang,
    topic: serviceShortLabel(input.service),
    details,
    message: input.message,
    name: input.name,
    contact: input.contact,
    company: input.company,
    source: meta.source,
  };
}

/** Mốc thời gian khách chọn (nếu form có hỏi), dùng cho tiêu đề email */
export function legacyTimeline(input: ContactInput): string | undefined {
  const timeline = commonQuestions.find((question) => question.id === "timeline");
  return timeline ? answerLabels(timeline, input)[0] : undefined;
}
