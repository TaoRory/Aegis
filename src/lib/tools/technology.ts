/**
 * Bảng hỏi "Kiểm tra công nghệ": chấm mức độ sẵn sàng và quy đổi giờ công (đề xuất phễu 2026-12-12, mục B4 và B5).
 * Thuần logic, không đọc chữ hiển thị và không gọi mạng: chạy được ở trình duyệt, ở máy chủ và trong kiểm thử.
 * Kết quả dựa trên khai báo của khách, không phải chứng nhận về an toàn hay độ ổn định của hệ thống.
 */
export const TECH_VERSION = "tech-v1";

export const TECH_GROUP_IDS = ["efficiency", "data", "tools", "control", "resilience"] as const;
export type TechGroupId = (typeof TECH_GROUP_IDS)[number];

export const TECH_QUESTION_IDS = ["q06", "q07", "q08", "q09", "q10", "q11", "q12", "q13", "q14"] as const;
export type TechQuestionId = (typeof TECH_QUESTION_IDS)[number];

/** Trọng số nhóm (tổng 100) và các câu thuộc nhóm; mỗi câu chia đều trọng số của nhóm */
export const TECH_GROUPS: Record<TechGroupId, { weight: number; questions: readonly TechQuestionId[] }> = {
  efficiency: { weight: 25, questions: ["q06", "q07"] },
  data: { weight: 20, questions: ["q08"] },
  tools: { weight: 15, questions: ["q09", "q10"] },
  control: { weight: 20, questions: ["q11", "q12"] },
  resilience: { weight: 20, questions: ["q13", "q14"] },
};

/** 0, 1, 2: điểm của lựa chọn. "unknown": chưa biết (tính vào phần thiếu dữ liệu). "na": không áp dụng (loại khỏi mẫu). */
export type TechAnswer = 0 | 1 | 2 | "unknown" | "na";
export type TechAnswers = Partial<Record<TechQuestionId, TechAnswer>>;

/** Dưới ngưỡng này chỉ hiện nhận xét, không hiện điểm tổng */
export const TECH_MIN_COVERAGE = 0.7;

export type TechBand = "low" | "mid" | "high";

export type TechScore = {
  /** Điểm tổng 0..100, null khi độ phủ dưới ngưỡng */
  score: number | null;
  /** Phần trọng số đã có câu trả lời chấm được, 0..1 */
  coverage: number;
  band: TechBand | null;
  groups: { id: TechGroupId; score: number | null; answered: number; applicable: number }[];
  /** Các câu chưa đạt điểm tối đa, yếu nhất trước (điểm thấp trước, cùng điểm thì trọng số lớn trước) */
  weakest: { id: TechQuestionId; points: 0 | 1 }[];
};

const isPoints = (answer: TechAnswer | undefined): answer is 0 | 1 | 2 => answer === 0 || answer === 1 || answer === 2;

export function techBand(score: number): TechBand {
  if (score < 50) return "low";
  if (score < 75) return "mid";
  return "high";
}

export function scoreTech(answers: TechAnswers): TechScore {
  let applicableWeight = 0;
  let answeredWeight = 0;
  let earned = 0;
  const weak: { id: TechQuestionId; points: 0 | 1; weight: number }[] = [];

  const groups = TECH_GROUP_IDS.map((id) => {
    const group = TECH_GROUPS[id];
    // Câu không áp dụng bị loại khỏi mẫu TRƯỚC khi chia trọng số của nhóm
    const applicable = group.questions.filter((q) => answers[q] !== "na");
    const each = applicable.length ? group.weight / applicable.length : 0;
    let groupAnswered = 0;
    let groupEarned = 0;
    for (const q of applicable) {
      applicableWeight += each;
      const answer = answers[q];
      if (!isPoints(answer)) continue;
      groupAnswered += 1;
      answeredWeight += each;
      earned += (each * answer) / 2;
      groupEarned += answer / 2;
      if (answer !== 2) weak.push({ id: q, points: answer, weight: each });
    }
    return {
      id,
      score: groupAnswered ? Math.round((100 * groupEarned) / groupAnswered) : null,
      answered: groupAnswered,
      applicable: applicable.length,
    };
  });

  const coverage = applicableWeight ? answeredWeight / applicableWeight : 0;
  const score = answeredWeight && coverage >= TECH_MIN_COVERAGE ? Math.round((100 * earned) / answeredWeight) : null;
  weak.sort((a, b) => a.points - b.points || b.weight - a.weight);

  return {
    score,
    coverage,
    band: score === null ? null : techBand(score),
    groups,
    weakest: weak.map(({ id, points }) => ({ id, points })),
  };
}

/** Một việc lặp lại do khách khai (tối đa ba việc) */
export type TechTask = {
  name: string;
  /** Phút cho mỗi lần làm */
  minutes: number;
  /** Số lần mỗi tháng */
  times: number;
  /** Số người cùng làm */
  people: number;
  /** Phần có thể tự động hoá, 0..100, do khách tự ước tính. null = chưa nhập */
  ratio: number | null;
};

export const TECH_MAX_TASKS = 3;

export function taskHours(task: Pick<TechTask, "minutes" | "times" | "people">): number {
  const hours = (task.minutes * task.times * task.people) / 60;
  return Number.isFinite(hours) && hours > 0 ? hours : 0;
}

export type TechHours = {
  /** Tổng giờ mỗi tháng của các việc đã khai */
  current: number;
  /** Giờ có thể tự động hoá (chỉ tính việc đã nhập tỷ lệ) */
  automatable: number;
  /** Giờ kiểm tra lại mỗi tháng do khách nhập */
  review: number;
  /** Giờ tiết kiệm sau khi trừ thời gian kiểm tra. Âm = cách mới tốn thêm thời gian. null khi chưa việc nào có tỷ lệ */
  saved: number | null;
  /** Mọi việc đã khai đều có tỷ lệ */
  complete: boolean;
  /** Giá trị thời gian theo chi phí mỗi giờ khách nhập; null khi không nhập hoặc chưa tính được giờ */
  value: number | null;
};

const round1 = (value: number) => Math.round(value * 10) / 10;

/**
 * Quy đổi giờ công. Không cộng việc trùng nhau (mỗi việc khách khai được coi là riêng biệt), không suy ra số người cần cắt.
 * Ví dụ của đề xuất: 80 báo cáo × 15 phút × 1 người = 20 giờ; tự động 60%, kiểm tra 2 giờ → tiết kiệm 10 giờ; 75.000đ/giờ → 750.000đ.
 */
export function estimateHours(tasks: TechTask[], reviewHours: number, hourlyCost: number | null = null): TechHours {
  const valid = tasks.slice(0, TECH_MAX_TASKS).filter((task) => taskHours(task) > 0);
  const current = valid.reduce((sum, task) => sum + taskHours(task), 0);
  const rated = valid.filter((task) => task.ratio !== null);
  const automatable = rated.reduce((sum, task) => sum + (taskHours(task) * Math.min(100, Math.max(0, task.ratio ?? 0))) / 100, 0);
  const review = Number.isFinite(reviewHours) && reviewHours > 0 ? reviewHours : 0;
  const saved = rated.length ? round1(automatable - review) : null;
  const cost = hourlyCost !== null && Number.isFinite(hourlyCost) && hourlyCost > 0 ? hourlyCost : null;
  return {
    current: round1(current),
    automatable: round1(automatable),
    review: round1(review),
    saved,
    complete: valid.length > 0 && rated.length === valid.length,
    value: saved !== null && cost !== null ? Math.round(saved * cost) : null,
  };
}
