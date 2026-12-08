import type { SiteLang } from "./routes";

/**
 * Chữ trang Về Aegis của bản 2.0, theo đề xuất chuẩn hoá nội dung v2 (feedbacks/, 2026-12-08).
 * Ghi đè lên từ điển cũ trong `getMain` (index.ts), nên /demo2 giữ nguyên chữ của nó.
 * Tên ba nguyên tắc giữ như cũ; chỉ phần mô tả đổi. Bản tiếng Anh dịch từ bản tiếng Việt.
 */
type AboutCopy = {
  title: string;
  statement: string;
  problem: string;
  mission: string;
  /** Khối tối: nhãn nhỏ phía trên và câu lớn */
  promiseLabel: string;
  promise: string;
  /** Mô tả ba nguyên tắc, cùng thứ tự với tên: Tin cậy, Vững chắc, Đồng hành */
  values: [string, string, string];
};

export const aboutCopy: Record<SiteLang, AboutCopy> = {
  vi: {
    title: "Đối tác kiến tạo tài sản số và tăng trưởng doanh nghiệp.",
    statement: "Aegis kết hợp công nghệ, AI và marketing để giúp doanh nghiệp xây dựng nền tảng số phù hợp, tối ưu vận hành và phát triển bền vững.",
    problem:
      "Nhiều startup và doanh nghiệp vừa và nhỏ có nhu cầu phát triển công nghệ nhưng chưa có đủ nguồn lực chuyên môn để biến ý tưởng thành hệ thống vận hành hiệu quả.",
    mission:
      "Đồng hành cùng doanh nghiệp từ tư vấn, phát triển giải pháp công nghệ đến triển khai marketing, giúp doanh nghiệp làm chủ nền tảng số và xây dựng năng lực phát triển lâu dài.",
    promiseLabel: "Quyền làm chủ thuộc về doanh nghiệp",
    promise: "Aegis ưu tiên giải pháp dễ tiếp cận, có tài liệu hướng dẫn và quyền quản trị rõ ràng để đội ngũ chủ động vận hành.",
    values: [
      "Minh bạch phạm vi, tiến độ và trách nhiệm.",
      "Ưu tiên nền tảng ổn định, dễ bảo trì và mở rộng.",
      "Hỗ trợ doanh nghiệp từ tư vấn đến chuyển giao, theo phạm vi hợp tác.",
    ],
  },
  en: {
    title: "Your partner in building digital assets and driving growth.",
    statement: "Aegis brings together technology, AI and marketing to help businesses build the right digital platform, run more efficiently and grow sustainably.",
    problem:
      "Many startups and small and medium-sized businesses want to develop technology but lack the specialist resources to turn ideas into systems that run efficiently.",
    mission:
      "To work alongside businesses from advice and technology solutions through to marketing, so they own their digital platform and build the capacity to grow over the long term.",
    promiseLabel: "Ownership stays with your business",
    promise: "Aegis favours solutions that are easy to pick up, with clear documentation and admin access, so your team can run things on its own.",
    values: [
      "Clear scope, timelines and responsibilities.",
      "Stable foundations that are easy to maintain and extend.",
      "Support from first advice to handover, within the agreed scope.",
    ],
  },
};
