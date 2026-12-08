import type { SiteLang } from "./routes";

/**
 * Chữ của trang chủ bản 2.0 và các chữ dùng chung (nút, lời mời cuối trang).
 * ⚑ NHÁP: chủ dự án sẽ chỉnh sau. Viết lại 2026-12-06 theo góp ý "chữ còn giống AI, thiếu tính người và điểm chạm":
 * nói bằng chuyện chủ doanh nghiệp gặp hằng ngày (chép tay từ Zalo sang Excel…), câu ngắn, không khẩu hiệu.
 * Dữ kiện: Aegis tư vấn, thiết kế và xây website / web app / app quản trị, bàn giao mã nguồn + tên miền + hosting + tài liệu
 * + quyền quản trị; marketing chạy theo tháng.
 * Không có số liệu, khách hàng, lời chứng thực hay giá. Hai ngôn ngữ phải cùng một khuôn.
 *
 * Hướng hiện tại: làm nổi bật HAI việc: "tư vấn, xây web app (tài sản số doanh nghiệp)" và "marketing thuê ngoài".
 * Đào tạo AI tạm ẩn vì chưa có sản phẩm.
 */
type HomeCopy = {
  cta: string;
  hero: {
    /** [phần thường, phần tô nổi] */
    h1: [string, string];
    lead: string;
    secondary: string;
    /** Nhãn của ba nút trên khối "tài sản số" ở màn đầu */
    assetLabel: string;
    modes: { own: string; grow: string; amplify: string };
    notes: { own: string; grow: string; amplify: string };
    seeMode: string;
  };
  /** Tiêu đề hai dòng của cảnh "tài sản lớn lên" (dòng đầu màu mực, dòng sau tông phụ) */
  storyTitle: [string, string];
  /** Nhãn nhỏ trên hai lối của cảnh "tài sản lớn lên" */
  storyChips: { site: string; marketing: string };
  duo: { title: string; lead: string; open: string };
  final: { title: string; call: string; callLine: string };
};

export const homeCopy: Record<SiteLang, HomeCopy> = {
  vi: {
    cta: "Nhận tư vấn",
    hero: {
      // Chủ dự án viết (2026-12-08), giữ nguyên câu chữ
      h1: ["Kiến tạo tài sản số.", "Xây dựng giá trị bền vững."],
      lead: "Aegis đồng hành cùng doanh nghiệp kiến tạo tài sản số thông qua công nghệ, trí tuệ nhân tạo và chiến lược tăng trưởng. Từ thấu hiểu mô hình vận hành đến thiết kế và triển khai giải pháp, chúng tôi xây dựng những nền tảng mà doanh nghiệp thực sự làm chủ, có khả năng mở rộng và tạo ra giá trị lâu dài.",
      secondary: "Xem Aegis làm được gì",
      assetLabel: "Bấm thử một cách bắt đầu, xem phần nào được bật",
      modes: { own: "Web app", grow: "Web app + Marketing", amplify: "Marketing" },
      notes: {
        own: "Chỉ xây: website, web app hoặc app quản trị làm riêng. Giao kèm mã nguồn và mọi tài khoản, sau đó bạn tự chạy.",
        grow: "Xây xong rồi đi tiếp: Aegis lo thêm SEO, nội dung và mạng xã hội mỗi tháng.",
        amplify: "Bạn đã có website rồi. Aegis lo mạng xã hội và nội dung, tặng kèm một landing page cho chiến dịch.",
      },
      seeMode: "Xem kỹ hơn",
    },
    storyTitle: ["Kiến tạo để trường tồn.", "Phát triển để dẫn đầu."],
    storyChips: { site: "Web app", marketing: "Marketing" },
    duo: {
      title: "Bạn đang cần việc nào?",
      lead: "Chọn việc đang gấp hơn. Việc còn lại thêm sau, khi bạn thấy cần.",
      open: "Xem kỹ hơn",
    },
    final: {
      title: "Kể cho Aegis nghe bạn đang vướng ở đâu.",
      call: "Nhận tư vấn",
      callLine: "Phiếu ngắn, phần lớn là bấm chọn. Aegis đọc rồi gửi lại hướng làm đề xuất cho bạn.",
    },
  },
  en: {
    cta: "Talk to us",
    hero: {
      // Dòng tiêu đề do chủ dự án viết (2026-12-08); đoạn dẫn dịch từ bản tiếng Việt
      h1: ["Building digital assets.", "Creating lasting value."],
      lead: "Aegis works alongside businesses to build digital assets through technology, artificial intelligence and growth strategy. From understanding how you operate to designing and rolling out the solution, we build platforms your business truly owns, that can scale and that create lasting value.",
      secondary: "See what Aegis can build",
      assetLabel: "Try a starting point and see what switches on",
      modes: { own: "Web app", grow: "Web app + Marketing", amplify: "Marketing" },
      notes: {
        own: "Build only: a custom website, web app or admin app. Handed over with the source code and every account, and you run it from there.",
        grow: "Build, then keep going: Aegis adds SEO, content and social every month.",
        amplify: "You already have a website. Aegis runs social and content, with a campaign landing page included.",
      },
      seeMode: "Look closer",
    },
    storyTitle: ["Built to last.", "Grown to lead."],
    storyChips: { site: "Web app", marketing: "Marketing" },
    duo: {
      title: "Which one do you need right now?",
      lead: "Pick the more urgent one. The other can come later, when you feel the need.",
      open: "Look closer",
    },
    final: {
      title: "Tell Aegis where you're stuck.",
      call: "Talk to us",
      callLine: "A short form, mostly taps. Aegis reads it and replies with a suggested way forward.",
    },
  },
};
