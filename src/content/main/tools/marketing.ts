import type { PlanFieldKey, PlanStage } from "@/lib/tools/marketing-plan";

import type { SiteLang } from "../routes";

/**
 * Chữ của công cụ "Kế hoạch Marketing 30 ngày" (đề xuất phễu 2026-12-12, mục B7 và B8).
 * ⚑ NHÁP: do Claude soạn từ đề xuất, chờ chủ dự án chỉnh. Khuôn kế hoạch và bộ kiểm đầu ra ở src/lib/tools/marketing-plan.ts.
 * Kế hoạch do AI soạn từ thông tin khách khai: trang luôn ghi rõ điều đó. Nhánh "đã có kênh" đợt này chỉ dùng thông tin khách khai,
 * website không tự đọc kênh của khách hay của đối thủ. Không nhắc sản phẩm chưa mở trên website, không ghi giá.
 */
type Question = { label: string; hint?: string };

export type PlanCopy = {
  parts: { business: string; stage: string; confirm: string };
  fields: Record<Exclude<PlanFieldKey, "stage">, Question>;
  stage: { title: string; options: Record<PlanStage, { label: string; hint: string }> };
  /** Ba câu hỏi theo nhánh, không bắt buộc */
  details: Record<PlanStage, [Question, Question, Question]>;
  detailsNote: string;
  budget: Question;
  next: string;
  /** {n} = số mục bắt buộc còn trống */
  incomplete: string;
  confirm: { lead: string; goal: string; goalHint: string; summary: string; back: string; create: string };
  creating: string;
  creatingNote: string;
  errors: Record<string, string>;
  result: {
    aiNote: string;
    goalTitle: string;
    channelTitle: string;
    experimentsTitle: string;
    action: string;
    measure: string;
    captureTitle: string;
    weeksTitle: string;
    /** {n} = số thứ tự tuần */
    week: string;
    task: string;
    owner: string;
    done: string;
    resourcesTitle: string;
    assumptionsTitle: string;
    assumptionsLead: string;
    edit: string;
  };
  /** Tên mục gập giải thích cách làm (công cụ này không chấm điểm) */
  criteriaTitle: string;
  criteria: string[];
  /** Lời mời sau kế hoạch: chữ của form gửi yêu cầu (đi qua cổng lead chung) */
  invite: { title: string; lead: string; need: string };
};

export const planCopy: Record<SiteLang, PlanCopy> = {
  vi: {
    parts: { business: "Doanh nghiệp và mục tiêu", stage: "Hiện trạng Marketing", confirm: "Xác nhận mục tiêu" },
    fields: {
      brand: { label: "Tên thương hiệu" },
      industry: { label: "Ngành", hint: "Ví dụ: trung tâm ngoại ngữ" },
      market: { label: "Thị trường", hint: "Khu vực hoặc quốc gia doanh nghiệp muốn bán" },
      audience: { label: "Khách hàng mục tiêu", hint: "Họ là ai và thường tìm sản phẩm này ở đâu" },
      product: { label: "Sản phẩm hoặc dịch vụ chính" },
      goal: { label: "Một mục tiêu ưu tiên trong 30 ngày tới", hint: "Chỉ một mục tiêu. Ví dụ: có thêm người đăng ký kiểm tra đầu vào" },
    },
    stage: {
      title: "Doanh nghiệp đang ở giai đoạn nào?",
      options: {
        starting: { label: "Mới bắt đầu", hint: "Chưa có kênh Marketing nào chạy đều" },
        channels: { label: "Đã có kênh", hint: "Đã có website hoặc trang mạng xã hội đang hoạt động" },
        team: { label: "Đã có đội", hint: "Đã có người hoặc đội phụ trách Marketing" },
      },
    },
    details: {
      starting: [
        { label: "Ai có thể làm nội dung, và làm được loại nội dung nào?" },
        { label: "Mỗi tuần doanh nghiệp dành được bao nhiêu thời gian cho Marketing?" },
        { label: "Khách hàng thường dùng kênh nào?" },
      ],
      channels: [
        { label: "Doanh nghiệp đang dùng những kênh nào?" },
        { label: "Kênh nào đang mang khách về, kênh nào chưa?" },
        { label: "Lần đăng hoặc cập nhật gần nhất trên các kênh đó là khi nào?" },
      ],
      team: [
        { label: "Ai chịu trách nhiệm chính về Marketing?" },
        { label: "Công việc nào thường bị trễ?" },
        { label: "Doanh nghiệp đang đo doanh thu từ Marketing bằng cách nào?" },
      ],
    },
    detailsNote: "Ba câu dưới đây không bắt buộc. Câu nào chưa biết thì để trống: kế hoạch sẽ ghi rõ phần đó là giả định.",
    budget: { label: "Ngân sách dự kiến mỗi tháng (không bắt buộc)", hint: "Ghi theo cách doanh nghiệp quen dùng. Kế hoạch không tự đặt con số nào." },
    next: "Tiếp tục",
    incomplete: "Còn {n} mục bắt buộc chưa điền.",
    confirm: {
      lead: "Kế hoạch sẽ xoay quanh đúng mục tiêu này. Doanh nghiệp có thể sửa lại câu chữ trước khi tạo kế hoạch.",
      goal: "Mục tiêu của kế hoạch",
      goalHint: "Một câu ngắn, một mục tiêu.",
      summary: "Thông tin đã nhập",
      back: "Sửa thông tin",
      create: "Tạo kế hoạch 30 ngày",
    },
    creating: "Đang soạn kế hoạch…",
    creatingNote: "Việc này thường mất dưới một phút. Vui lòng giữ nguyên trang.",
    errors: {
      VALIDATION: "Thông tin chưa đủ để tạo kế hoạch. Vui lòng kiểm tra các mục bắt buộc.",
      RATE_LIMITED: "Bạn đã tạo nhiều kế hoạch trong thời gian ngắn. Vui lòng thử lại sau.",
      DAILY_LIMIT: "Công cụ đã hết lượt tạo kế hoạch của hôm nay. Vui lòng quay lại vào ngày mai.",
      NOT_CONFIGURED: "Công cụ chưa sẵn sàng. Vui lòng thử lại sau.",
      AI_FAILED: "Chưa tạo được kế hoạch lúc này. Thông tin đã nhập vẫn còn: vui lòng thử lại sau ít phút.",
      AI_REJECTED: "Bản kế hoạch AI soạn không qua được bước kiểm tra nội dung nên không được hiển thị. Vui lòng thử lại.",
      BAD_REQUEST: "Yêu cầu chưa hợp lệ. Vui lòng tải lại trang rồi thử lại.",
      NETWORK: "Không kết nối được tới máy chủ. Vui lòng kiểm tra mạng và thử lại.",
    },
    result: {
      aiNote: "Kế hoạch này do AI soạn từ thông tin doanh nghiệp cung cấp. Aegis chưa kiểm chứng thông tin đó, và kế hoạch không kèm số liệu thị trường.",
      goalTitle: "Mục tiêu",
      channelTitle: "Kênh ưu tiên",
      experimentsTitle: "Ba thử nghiệm",
      action: "Việc cần làm",
      measure: "Cách kiểm tra",
      captureTitle: "Cách ghi nhận khách quan tâm",
      weeksTitle: "Lịch bốn tuần",
      week: "Tuần {n}",
      task: "Đầu việc",
      owner: "Người phụ trách",
      done: "Điều kiện hoàn thành",
      resourcesTitle: "Nguồn lực cần có",
      assumptionsTitle: "Giả định của kế hoạch",
      assumptionsLead: "Kế hoạch dựa theo khai báo của doanh nghiệp. Những điểm dưới đây chưa được cho biết nên kế hoạch tạm giả định.",
      edit: "Sửa thông tin và tạo lại",
    },
    criteriaTitle: "Cách kế hoạch được soạn",
    criteria: [
      "Kế hoạch do một mô hình AI soạn, chỉ từ thông tin doanh nghiệp nhập trên trang này. Website không tự đọc website, mạng xã hội hay đối thủ của doanh nghiệp.",
      "Mỗi kế hoạch có đúng một kênh ưu tiên, ba thử nghiệm và lịch bốn tuần. Mỗi đầu việc có người phụ trách và điều kiện hoàn thành.",
      "Trước khi hiển thị, máy chủ kiểm lại bản kế hoạch: bản nào có tỷ lệ phần trăm, số tiền, số liệu hoặc đường dẫn mà doanh nghiệp không tự nhập thì bị loại.",
      "Kế hoạch không dự báo kết quả. Mỗi thử nghiệm kèm cách kiểm tra để doanh nghiệp tự đo.",
    ],
    invite: {
      title: "Cần người thực hiện kế hoạch này?",
      lead: "Doanh nghiệp cho biết phần việc nào muốn Aegis đảm nhận trong 30 ngày đầu. Aegis xem thông tin doanh nghiệp đã nhập và liên hệ lại để xác nhận thời gian trao đổi.",
      need: "Phần việc doanh nghiệp muốn Aegis đảm nhận (không bắt buộc)",
    },
  },
  en: {
    parts: { business: "Your business and goal", stage: "Where your marketing stands", confirm: "Confirm the goal" },
    fields: {
      brand: { label: "Brand name" },
      industry: { label: "Industry", hint: "For example: language school" },
      market: { label: "Market", hint: "The area or country you want to sell in" },
      audience: { label: "Target customers", hint: "Who they are and where they usually look for this product" },
      product: { label: "Main product or service" },
      goal: { label: "One priority goal for the next 30 days", hint: "One goal only. For example: more people booking a placement test" },
    },
    stage: {
      title: "Which stage are you at?",
      options: {
        starting: { label: "Just starting", hint: "No marketing channel is running regularly yet" },
        channels: { label: "Channels in place", hint: "A website or social page is already active" },
        team: { label: "Team in place", hint: "A person or team already looks after marketing" },
      },
    },
    details: {
      starting: [{ label: "Who can produce content, and what kind?" }, { label: "How much time can you give marketing each week?" }, { label: "Which channels do your customers usually use?" }],
      channels: [{ label: "Which channels are you using?" }, { label: "Which channels bring customers in, and which do not yet?" }, { label: "When did you last post or update those channels?" }],
      team: [{ label: "Who is mainly responsible for marketing?" }, { label: "Which tasks are usually late?" }, { label: "How do you measure revenue from marketing today?" }],
    },
    detailsNote: "The three questions below are optional. Leave any you cannot answer empty: the plan will mark that part as an assumption.",
    budget: { label: "Expected monthly budget (optional)", hint: "Write it the way you normally would. The plan does not set any figure for you." },
    next: "Continue",
    incomplete: "{n} required fields are still empty.",
    confirm: {
      lead: "The plan will be built around this goal. You can reword it before the plan is created.",
      goal: "Goal of the plan",
      goalHint: "One short sentence, one goal.",
      summary: "What you entered",
      back: "Edit details",
      create: "Create the 30-day plan",
    },
    creating: "Drafting the plan…",
    creatingNote: "This usually takes under a minute. Please keep this page open.",
    errors: {
      VALIDATION: "There is not enough information to create a plan. Please check the required fields.",
      RATE_LIMITED: "You have created several plans in a short time. Please try again later.",
      DAILY_LIMIT: "The tool has used up today's plans. Please come back tomorrow.",
      NOT_CONFIGURED: "The tool is not available yet. Please try again later.",
      AI_FAILED: "The plan could not be created right now. Your details are still here: please try again in a few minutes.",
      AI_REJECTED: "The plan drafted by AI did not pass the content check, so it is not shown. Please try again.",
      BAD_REQUEST: "The request was not valid. Please reload the page and try again.",
      NETWORK: "Could not reach the server. Please check your connection and try again.",
    },
    result: {
      aiNote: "This plan was drafted by AI from the information you provided. Aegis has not verified that information, and the plan contains no market data.",
      goalTitle: "Goal",
      channelTitle: "Priority channel",
      experimentsTitle: "Three experiments",
      action: "What to do",
      measure: "How to check",
      captureTitle: "How to record interested customers",
      weeksTitle: "Four-week schedule",
      week: "Week {n}",
      task: "Task",
      owner: "Owner",
      done: "Done when",
      resourcesTitle: "Resources needed",
      assumptionsTitle: "Assumptions in this plan",
      assumptionsLead: "The plan follows what you reported. The points below were not provided, so the plan assumes them for now.",
      edit: "Edit details and create again",
    },
    criteriaTitle: "How the plan is drafted",
    criteria: [
      "The plan is drafted by an AI model, only from what you enter on this page. The website does not read your website, your social pages or your competitors.",
      "Each plan has exactly one priority channel, three experiments and a four-week schedule. Every task has an owner and a done condition.",
      "Before the plan is shown, the server checks it: a plan with percentages, money amounts, statistics or links you did not enter yourself is rejected.",
      "The plan does not forecast results. Each experiment comes with a way for you to measure it yourself.",
    ],
    invite: {
      title: "Need someone to carry out this plan?",
      lead: "Tell Aegis which part of the plan you want handled in the first 30 days. Aegis reviews what you entered and contacts you to confirm a time to talk.",
      need: "The part you want Aegis to handle (optional)",
    },
  },
};
