import type { RouteKey, SiteLang } from "../routes";

/**
 * Công cụ miễn phí của website chính (phễu 2026-12-12): danh mục, ba lối vào trên trang chủ và chữ dùng chung của mọi công cụ.
 *
 * ⚑ NHÁP: chữ tiếng Việt do Claude soạn từ đề xuất phễu, chờ chủ dự án chỉnh. Tên nút tiếng Việt và toàn bộ tiêu đề, lời dẫn,
 * tên nút tiếng Anh lấy nguyên văn mục B1 của đề xuất. Không ghi giá, không nhắc sản phẩm chưa mở trên website.
 * Công cụ nào chưa mở (khoá chưa có trong SITE_LIVE) thì không hiện ở danh mục, trang chủ hay menu.
 */
export const TOOL_IDS = ["seo", "tech"] as const;
export type ToolId = (typeof TOOL_IDS)[number];

export const TOOL_ROUTE: Record<ToolId, RouteKey> = { seo: "toolSeo", tech: "toolTech" };

export type ToolEntry = {
  /** Tên công cụ (tiêu đề tab, danh mục, tin gửi cho đội Aegis) */
  name: string;
  /** Nhãn ngắn của lối vào */
  label: string;
  /** Câu hỏi của chủ doanh nghiệp, dùng làm tiêu đề lối vào và h1 của trang công cụ */
  question: string;
  lead: string;
  cta: string;
  /** Ba dòng so sánh ở trang danh mục */
  needs: string;
  time: string;
  limit: string;
};

type HubCopy = {
  title: string;
  lead: string;
  metaTitle: string;
  /** Khối ba lối vào trên trang chủ */
  home: { title: string; lead: string; all: string };
  facts: { needs: string; time: string; limit: string };
  tools: Record<ToolId, ToolEntry>;
};

export const hubCopy: Record<SiteLang, HubCopy> = {
  vi: {
    title: "Công cụ miễn phí để doanh nghiệp tự đánh giá.",
    lead: "Chọn vấn đề doanh nghiệp đang quan tâm. Kết quả hiển thị ngay, không cần để lại thông tin liên hệ.",
    metaTitle: "Công cụ miễn phí | Aegis",
    home: {
      title: "Bắt đầu bằng một bài kiểm tra miễn phí.",
      lead: "Doanh nghiệp xem kết quả trước, rồi mới quyết định có cần Aegis tư vấn hay không.",
      all: "Xem tất cả công cụ",
    },
    facts: { needs: "Cần nhập", time: "Thời gian", limit: "Giới hạn" },
    tools: {
      seo: {
        name: "Kiểm tra website",
        label: "Website & SEO",
        question: "Khách hàng có tìm thấy doanh nghiệp trên mạng không?",
        lead: "Kiểm tra một trang và xem lỗi SEO nào nên sửa trước.",
        cta: "Kiểm tra website",
        needs: "Địa chỉ một trang công khai",
        time: "Dưới một phút",
        limit: "Chỉ kiểm tra một trang. Kết quả không đại diện cho toàn bộ website hay thứ hạng trên Google.",
      },
      tech: {
        name: "Kiểm tra công nghệ",
        label: "Công nghệ",
        question: "Công việc thủ công đang tốn bao nhiêu thời gian của đội ngũ?",
        lead: "Ước tính số giờ doanh nghiệp có thể tiết kiệm mỗi tháng.",
        cta: "Ước tính thời gian tiết kiệm",
        needs: "Câu trả lời cho 15 câu hỏi về vận hành",
        time: "3 đến 5 phút",
        limit: "Kết quả dựa trên thông tin doanh nghiệp tự khai, không phải chứng nhận về an toàn hay độ ổn định của hệ thống.",
      },
    },
  },
  en: {
    title: "Free tools to assess your business.",
    lead: "Pick the question you care about. You see the result right away, with no contact details required.",
    metaTitle: "Free tools | Aegis",
    home: {
      title: "Start with a free check.",
      lead: "See the result first, then decide whether you need Aegis.",
      all: "See all tools",
    },
    facts: { needs: "You enter", time: "Time", limit: "Limits" },
    tools: {
      seo: {
        name: "Website check",
        label: "Website & SEO",
        question: "Can customers find you online?",
        lead: "Check one page and see which SEO issues to fix first.",
        cta: "Check my website",
        needs: "The address of one public page",
        time: "Under a minute",
        limit: "One page only. The result does not describe your whole website or your Google rankings.",
      },
      tech: {
        name: "Technology check",
        label: "Technology",
        question: "How much time does manual work cost your team?",
        lead: "Estimate the hours you could save each month.",
        cta: "Estimate time saved",
        needs: "Answers to 15 questions about your operations",
        time: "3 to 5 minutes",
        limit: "The result is based on what you report. It does not certify the safety or stability of your systems.",
      },
    },
  },
};

/** Chữ dùng chung của khung công cụ: trạng thái, hành động sau kết quả, form yêu cầu lịch */
export type ToolUi = {
  back: string;
  /** Hiện khi trình duyệt tắt JavaScript */
  noJs: string;
  resultTitle: string;
  score: string;
  coverage: string;
  /** {n} = phần trăm đã đo */
  coverageNote: string;
  noScore: string;
  criteria: string;
  /** {v} = mã phiên bản tiêu chí */
  version: string;
  actions: { print: string; book: string; restart: string };
  booking: {
    title: string;
    lead: string;
    name: string;
    contact: string;
    company: string;
    slot: string;
    slotHint: string;
    need: string;
    send: string;
    doneTitle: string;
    doneBody: string;
  };
};

export const toolUi: Record<SiteLang, ToolUi> = {
  vi: {
    back: "Tất cả công cụ",
    noJs: "Công cụ này cần JavaScript để chạy. Vui lòng bật JavaScript trong trình duyệt.",
    resultTitle: "Kết quả",
    score: "Điểm",
    coverage: "Độ phủ",
    coverageNote: "Đã đo được {n}% tiêu chí.",
    noScore: "Chưa đủ dữ liệu để chấm điểm tổng. Phần dưới là nhận xét từ những gì đã đo được.",
    criteria: "Cách chấm điểm",
    version: "Phiên bản tiêu chí: {v}",
    actions: { print: "In hoặc lưu PDF", book: "Đặt lịch tư vấn", restart: "Làm lại từ đầu" },
    booking: {
      title: "Đặt lịch tư vấn với Aegis",
      lead: "Aegis xem kết quả này trước buổi hẹn và liên hệ lại để xác nhận thời gian.",
      name: "Họ tên",
      contact: "Email hoặc số điện thoại / Zalo",
      company: "Công ty (không bắt buộc)",
      slot: "Khung giờ mong muốn (không bắt buộc)",
      slotHint: "Ví dụ: sáng thứ Ba hoặc chiều thứ Năm",
      need: "Điều doanh nghiệp muốn trao đổi (không bắt buộc)",
      send: "Gửi yêu cầu đặt lịch",
      doneTitle: "Đã nhận yêu cầu.",
      doneBody: "Aegis sẽ liên hệ qua kênh bạn để lại để xác nhận thời gian. Lịch hẹn chỉ được chốt sau khi hai bên xác nhận.",
    },
  },
  en: {
    back: "All tools",
    noJs: "This tool needs JavaScript to run. Please enable JavaScript in your browser.",
    resultTitle: "Result",
    score: "Score",
    coverage: "Coverage",
    coverageNote: "{n}% of the criteria were measured.",
    noScore: "There is not enough data for an overall score. The notes below come from what could be measured.",
    criteria: "How the score works",
    version: "Criteria version: {v}",
    actions: { print: "Print or save as PDF", book: "Book a consultation", restart: "Start over" },
    booking: {
      title: "Book a consultation with Aegis",
      lead: "Aegis reviews this result before the call and contacts you to confirm a time.",
      name: "Full name",
      contact: "Email or phone number",
      company: "Company (optional)",
      slot: "Preferred time (optional)",
      slotHint: "For example: Tuesday morning or Thursday afternoon",
      need: "What you would like to discuss (optional)",
      send: "Send booking request",
      doneTitle: "Request received.",
      doneBody: "Aegis will contact you through the channel you left to confirm a time. The meeting is only set once both sides confirm.",
    },
  },
};
