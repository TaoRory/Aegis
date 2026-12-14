import type { SiteLang } from "../routes";

/**
 * Chính sách bảo mật của website chính. Bắt buộc có trước khi mở công cụ miễn phí (đề xuất phễu 2026-12-12).
 *
 * ⚑ NHÁP: do Claude soạn từ cách website THỰC SỰ xử lý dữ liệu (đọc từ mã nguồn), chờ chủ dự án và người phụ trách pháp lý duyệt:
 * - form gửi qua src/lib/leads (email qua Resend, tin nhắn qua Slack), website không có cơ sở dữ liệu;
 * - giới hạn tần suất dùng địa chỉ IP (src/lib/rate-limit.ts);
 * - công cụ Kiểm tra website gọi máy chủ công cụ SEO của Aegis, không lưu kết quả;
 * - công cụ Kiểm tra công nghệ và Chi phí đội Marketing chấm trên trình duyệt, lưu tạm trong sessionStorage;
 * - công cụ Kế hoạch Marketing gửi thông tin khách nhập tới model AI (src/lib/tools/plan-ai.ts), không lưu: GPT của OpenAI khi có
 *   OPENAI_API_KEY, không thì Claude qua Vercel AI Gateway. Trang chỉ hiện mục của đường đang chạy; đổi PLAN_MODEL sang
 *   nhà cung cấp khác thì sửa câu chữ ở mục này;
 * - báo cáo khách tự xin qua email lưu 30 ngày trên Upstash (REPORT_TTL_DAYS ở src/lib/tools/report.ts; kiểm thử buộc con số ở đây khớp).
 * Ngoài thời hạn của báo cáo, chưa có dữ kiện về thời hạn lưu trữ khác nên KHÔNG ghi. Mục có `when` chỉ hiện khi tính năng tương ứng đang bật.
 * Đổi cách xử lý dữ liệu thì sửa file này cùng lúc và đổi ngày cập nhật.
 */
/** Công cụ Kế hoạch tách theo đường gọi model đang chạy (planProvider ở src/lib/tools/plan-ai.ts), để trang nêu đúng bên nhận dữ liệu */
export type PolicyWhen = "toolSeo" | "toolTech" | "toolCost" | "toolPlanOpenai" | "toolPlanGateway" | "report" | "analytics";
type Item = { name: string; text: string; when?: PolicyWhen };
/** Dòng thân bài: chuỗi thường, hoặc dòng chỉ hiện khi một tính năng đang bật */
type Line = string | { text: string; when: PolicyWhen };
type Section = { title: string; body?: Line[]; items?: Item[] };

type PrivacyCopy = {
  metaTitle: string;
  title: string;
  lead: string;
  updated: string;
  sections: Section[];
  /** Mục cuối: câu dẫn + chữ của liên kết tới trang Liên hệ */
  contact: { title: string; body: string; link: string };
};

export const PRIVACY_UPDATED = "2026-12-12";

export const privacyCopy: Record<SiteLang, PrivacyCopy> = {
  vi: {
    metaTitle: "Chính sách bảo mật | Aegis",
    title: "Chính sách bảo mật",
    lead: "Trang này cho biết website của Aegis thu thập thông tin gì, dùng vào việc gì và gửi tới đâu.",
    updated: "Cập nhật ngày 13/12/2026",
    sections: [
      {
        title: "Thông tin Aegis thu thập",
        items: [
          { name: "Form nhận tư vấn và yêu cầu đặt lịch", text: "Họ tên, email hoặc số điện thoại, tên công ty nếu có, các câu trả lời và nội dung doanh nghiệp tự nhập." },
          { name: "Công cụ Kiểm tra website", text: "Địa chỉ trang doanh nghiệp nhập. Máy chủ của Aegis mở trang đó một lần để đọc nội dung công khai rồi trả kết quả về trình duyệt. Để đo tốc độ tải trang, địa chỉ này cũng được gửi tới Google PageSpeed Insights (dịch vụ của Google). Website không lưu kết quả kiểm tra. Tên miền của trang được ghi tạm trong thời gian ngắn để giới hạn số lần kiểm tra.", when: "toolSeo" },
          { name: "Công cụ Kiểm tra công nghệ", text: "Câu trả lời được chấm điểm ngay trên trình duyệt và lưu tạm trong trình duyệt của doanh nghiệp cho tới khi đóng thẻ. Câu trả lời chỉ được gửi cho Aegis khi doanh nghiệp bấm gửi yêu cầu đặt lịch.", when: "toolTech" },
          { name: "Công cụ Chi phí đội Marketing", text: "Các con số được tính ngay trên trình duyệt và lưu tạm trong trình duyệt của doanh nghiệp cho tới khi đóng thẻ. Khi doanh nghiệp gửi yêu cầu báo giá, chỉ khối lượng công việc được gửi cho Aegis. Các con số chi phí không được gửi kèm.", when: "toolCost" },
          { name: "Công cụ Kế hoạch Marketing 30 ngày", text: "Thông tin doanh nghiệp nhập được gửi tới mô hình AI GPT của OpenAI để soạn kế hoạch. Website không lưu thông tin này và không lưu bản kế hoạch. Kế hoạch được giữ tạm trong trình duyệt của doanh nghiệp cho tới khi đóng thẻ. Khi doanh nghiệp gửi yêu cầu cho Aegis, thông tin đã nhập được gửi kèm, bản kế hoạch thì không.", when: "toolPlanOpenai" },
          { name: "Công cụ Kế hoạch Marketing 30 ngày", text: "Thông tin doanh nghiệp nhập được gửi tới mô hình AI Claude của Anthropic, thông qua dịch vụ Vercel AI Gateway, để soạn kế hoạch. Website không lưu thông tin này và không lưu bản kế hoạch. Kế hoạch được giữ tạm trong trình duyệt của doanh nghiệp cho tới khi đóng thẻ. Khi doanh nghiệp gửi yêu cầu cho Aegis, thông tin đã nhập được gửi kèm, bản kế hoạch thì không.", when: "toolPlanGateway" },
          { name: "Báo cáo gửi qua email", text: "Chỉ khi doanh nghiệp bấm gửi báo cáo qua email, website mới lưu bản kết quả đó trong 30 ngày rồi tự xoá, và gửi một liên kết riêng tới email đã nhập. Ai có liên kết đều xem được báo cáo. Website không lưu địa chỉ email cùng báo cáo, không đưa vào danh sách nhận tin và không chuyển cho nhân viên liên hệ. Một mã băm của địa chỉ email được giữ trong một giờ để giới hạn số lần gửi.", when: "report" },
          { name: "Địa chỉ IP", text: "Dùng để giới hạn số lần gửi trong một khoảng thời gian ngắn, nhằm chống gửi tự động." },
          { name: "Số liệu đo lường", text: "Website dùng Google Analytics để ghi lượt xem trang và bốn sự kiện của công cụ miễn phí: bắt đầu, có kết quả, yêu cầu gửi báo cáo, yêu cầu đặt lịch. Sự kiện chỉ kèm tên công cụ. Website không gửi địa chỉ trang đã kiểm tra, câu trả lời hay thông tin liên hệ vào Google Analytics. Trang báo cáo riêng gửi qua email không được đo lường.", when: "analytics" },
        ],
      },
      {
        title: "Mục đích sử dụng",
        body: [
          "Aegis dùng thông tin từ form để liên hệ lại theo yêu cầu của doanh nghiệp và chuẩn bị nội dung buổi tư vấn.",
          "Doanh nghiệp xem được kết quả của các công cụ miễn phí mà không cần để lại thông tin liên hệ.",
          "Aegis không bán thông tin này cho bên thứ ba.",
        ],
      },
      {
        title: "Nơi thông tin được gửi tới",
        body: [
          "Thông tin từ form được chuyển tới hộp thư và kênh nhắn tin nội bộ của đội ngũ Aegis, thông qua dịch vụ gửi email Resend và ứng dụng Slack.",
          "Website chạy trên hạ tầng của Vercel. Thông tin từ form không được lưu trên website: chỉ được chuyển tới hộp thư và kênh nhắn tin nói trên.",
          { text: "Bản báo cáo doanh nghiệp yêu cầu gửi qua email được lưu trên dịch vụ lưu trữ Upstash. Email chứa liên kết được gửi qua dịch vụ Resend.", when: "report" },
        ],
      },
      {
        title: "Quyền của doanh nghiệp",
        body: ["Doanh nghiệp có thể yêu cầu Aegis cho biết, chỉnh sửa hoặc xoá thông tin đã gửi."],
      },
    ],
    contact: { title: "Liên hệ về dữ liệu", body: "Mọi yêu cầu liên quan đến thông tin đã gửi, vui lòng gửi qua", link: "trang Liên hệ" },
  },
  en: {
    metaTitle: "Privacy policy | Aegis",
    title: "Privacy policy",
    lead: "This page explains what information the Aegis website collects, what it is used for and where it is sent.",
    updated: "Updated 13 December 2026",
    sections: [
      {
        title: "Information Aegis collects",
        items: [
          { name: "Consultation form and booking requests", text: "Your name, email or phone number, company name if provided, your answers and anything you type in." },
          { name: "Website check tool", text: "The page address you enter. The Aegis server opens that page once to read its public content and returns the result to your browser. To measure loading speed, the address is also sent to Google PageSpeed Insights (a Google service). The website does not store the result. The page's domain name is kept briefly to limit how many checks can be run.", when: "toolSeo" },
          { name: "Technology check tool", text: "Your answers are scored in your browser and kept in your browser until you close the tab. They are sent to Aegis only when you submit a booking request.", when: "toolTech" },
          { name: "Marketing team cost tool", text: "The figures are calculated in your browser and kept in your browser until you close the tab. When you request a quote, only the workload is sent to Aegis. The cost figures are not sent.", when: "toolCost" },
          { name: "30-day marketing plan tool", text: "What you enter is sent to OpenAI's GPT AI model to draft the plan. The website does not store this information or the plan. The plan is kept in your browser until you close the tab. When you send a request to Aegis, what you entered is included and the plan is not.", when: "toolPlanOpenai" },
          { name: "30-day marketing plan tool", text: "What you enter is sent to Anthropic's Claude AI model, through the Vercel AI Gateway service, to draft the plan. The website does not store this information or the plan. The plan is kept in your browser until you close the tab. When you send a request to Aegis, what you entered is included and the plan is not.", when: "toolPlanGateway" },
          { name: "Reports sent by email", text: "Only when you ask for a report by email does the website store that result, for 30 days, after which it is deleted automatically, and send a private link to the address you enter. Anyone with the link can view the report. The website does not store the email address with the report, add it to a mailing list or pass it to anyone to contact you. A hash of the address is kept for one hour to limit how many emails can be sent to it.", when: "report" },
          { name: "IP address", text: "Used to limit how many requests can be sent in a short period, to prevent automated submissions." },
          { name: "Measurement", text: "The website uses Google Analytics to record page views and four free-tool events: started, result ready, report requested, booking requested. Events carry the tool name only. The website does not send checked addresses, answers or contact details to Google Analytics. Private report pages sent by email are not measured.", when: "analytics" },
        ],
      },
      {
        title: "How it is used",
        body: [
          "Aegis uses form information to contact you as requested and to prepare for the consultation.",
          "You can see the result of the free tools without leaving any contact details.",
          "Aegis does not sell this information to third parties.",
        ],
      },
      {
        title: "Where it is sent",
        body: [
          "Form information is delivered to the Aegis team's inbox and internal messaging channel, through the Resend email service and Slack.",
          "The website runs on Vercel infrastructure. Form information is not stored on the website: it is only delivered to the inbox and messaging channel above.",
          { text: "A report you ask to receive by email is stored on the Upstash storage service. The email with the link is sent through the Resend email service.", when: "report" },
        ],
      },
      {
        title: "Your rights",
        body: ["You can ask Aegis to tell you what was sent, to correct it or to delete it."],
      },
    ],
    contact: { title: "Data requests", body: "For any request about information you have sent, please use", link: "the Contact page" },
  },
};
