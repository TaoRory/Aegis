import type { SiteLang } from "../routes";

/**
 * Chính sách bảo mật của website chính. Bắt buộc có trước khi mở công cụ miễn phí (đề xuất phễu 2026-12-12).
 *
 * ⚑ NHÁP: do Claude soạn từ cách website THỰC SỰ xử lý dữ liệu (đọc từ mã nguồn), chờ chủ dự án và người phụ trách pháp lý duyệt:
 * - form gửi qua src/lib/leads (email qua Resend, tin nhắn qua Slack), website không có cơ sở dữ liệu;
 * - giới hạn tần suất dùng địa chỉ IP (src/lib/rate-limit.ts);
 * - công cụ Kiểm tra website gọi máy chủ công cụ SEO của Aegis, không lưu kết quả;
 * - công cụ Kiểm tra công nghệ chấm trên trình duyệt, lưu tạm trong sessionStorage.
 * Chưa có dữ kiện về thời hạn lưu trữ nên KHÔNG ghi thời hạn. Mục có `when` chỉ hiện khi tính năng tương ứng đang bật.
 * Đổi cách xử lý dữ liệu thì sửa file này cùng lúc và đổi ngày cập nhật.
 */
export type PolicyWhen = "toolSeo" | "toolTech" | "analytics";
type Item = { name: string; text: string; when?: PolicyWhen };
type Section = { title: string; body?: string[]; items?: Item[] };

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
    updated: "Cập nhật ngày 12/12/2026",
    sections: [
      {
        title: "Thông tin Aegis thu thập",
        items: [
          { name: "Form nhận tư vấn và yêu cầu đặt lịch", text: "Họ tên, email hoặc số điện thoại, tên công ty nếu có, các câu trả lời và nội dung doanh nghiệp tự nhập." },
          { name: "Công cụ Kiểm tra website", text: "Địa chỉ trang doanh nghiệp nhập. Máy chủ của Aegis mở trang đó một lần để đọc nội dung công khai rồi trả kết quả về trình duyệt. Website không lưu kết quả kiểm tra. Tên miền của trang được ghi tạm trong thời gian ngắn để giới hạn số lần kiểm tra.", when: "toolSeo" },
          { name: "Công cụ Kiểm tra công nghệ", text: "Câu trả lời được chấm điểm ngay trên trình duyệt và lưu tạm trong trình duyệt của doanh nghiệp cho tới khi đóng thẻ. Câu trả lời chỉ được gửi cho Aegis khi doanh nghiệp bấm gửi yêu cầu đặt lịch.", when: "toolTech" },
          { name: "Địa chỉ IP", text: "Dùng để giới hạn số lần gửi trong một khoảng thời gian ngắn, nhằm chống gửi tự động." },
          { name: "Số liệu đo lường", text: "Website dùng Google Analytics để ghi lượt xem trang và ba sự kiện của công cụ miễn phí: bắt đầu, có kết quả, yêu cầu đặt lịch. Sự kiện chỉ kèm tên công cụ. Website không gửi địa chỉ trang đã kiểm tra, câu trả lời hay thông tin liên hệ vào Google Analytics.", when: "analytics" },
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
          "Website chạy trên hạ tầng của Vercel. Website không có cơ sở dữ liệu riêng để lưu thông tin khách hàng.",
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
    updated: "Updated 12 December 2026",
    sections: [
      {
        title: "Information Aegis collects",
        items: [
          { name: "Consultation form and booking requests", text: "Your name, email or phone number, company name if provided, your answers and anything you type in." },
          { name: "Website check tool", text: "The page address you enter. The Aegis server opens that page once to read its public content and returns the result to your browser. The website does not store the result. The page's domain name is kept briefly to limit how many checks can be run.", when: "toolSeo" },
          { name: "Technology check tool", text: "Your answers are scored in your browser and kept in your browser until you close the tab. They are sent to Aegis only when you submit a booking request.", when: "toolTech" },
          { name: "IP address", text: "Used to limit how many requests can be sent in a short period, to prevent automated submissions." },
          { name: "Measurement", text: "The website uses Google Analytics to record page views and three free-tool events: started, result ready, booking requested. Events carry the tool name only. The website does not send checked addresses, answers or contact details to Google Analytics.", when: "analytics" },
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
          "The website runs on Vercel infrastructure. It has no database of its own that stores customer information.",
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
