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
  /** Chú thích hai đường của biểu đồ và dòng ghi chú dưới biểu đồ */
  storyLegend: { flat: string; asset: string; note: string };
  /** Năm mốc của lối "Bắt đầu từ website" */
  milestones: { title: string; text: string }[];
  /** Nhãn của lớp AI trên khối "tài sản số" ở màn đầu */
  aiLabel: string;
  duo: { title: string; lead: string; open: string };
  final: { title: string; call: string; callLine: string };
};

export const homeCopy: Record<SiteLang, HomeCopy> = {
  vi: {
    cta: "Nhận tư vấn",
    hero: {
      // Chủ dự án viết (2026-12-08), giữ nguyên câu chữ. Đoạn dẫn, nút phụ, nhãn khối: theo đề xuất chuẩn hoá nội dung v2 (feedbacks/, 2026-12-08)
      h1: ["Kiến tạo tài sản số.", "Xây dựng giá trị bền vững."],
      lead: "Aegis kết hợp công nghệ, trí tuệ nhân tạo và marketing để xây dựng những nền tảng số mà doanh nghiệp có thể làm chủ, vận hành hiệu quả và phát triển lâu dài.",
      secondary: "Khám phá giải pháp",
      assetLabel: "Khám phá từng hướng triển khai.",
      modes: { own: "Web app", grow: "Web app + Marketing", amplify: "Marketing" },
      notes: {
        own: "Chỉ xây: website, web app hoặc app quản trị làm riêng. Giao kèm mã nguồn và mọi tài khoản, sau đó bạn tự chạy.",
        grow: "Tiếp nối nền tảng công nghệ bằng SEO, nội dung và marketing để phát triển sự hiện diện số.",
        amplify: "Bạn đã có website rồi. Aegis lo mạng xã hội và nội dung, tặng kèm một landing page cho chiến dịch.",
      },
      seeMode: "Xem kỹ hơn",
    },
    // Theo đề xuất chuẩn hoá nội dung v2 (2026-12-08)
    storyTitle: ["Xây dựng là điểm khởi đầu.", "Gia tăng giá trị là hành trình."],
    storyChips: { site: "Web app", marketing: "Marketing" },
    storyLegend: {
      flat: "Website không được phát triển",
      asset: "Tài sản số được đầu tư liên tục",
      note: "Minh họa mô hình phát triển, không đại diện cho số liệu thực tế.",
    },
    milestones: [
      { title: "Ra mắt.", text: "Đưa website vào hoạt động với nền tảng kỹ thuật hoàn chỉnh." },
      { title: "Bàn giao.", text: "Chuyển giao tài sản và quyền quản trị theo phạm vi dự án." },
      { title: "Tối ưu tìm kiếm.", text: "Xây dựng nền tảng SEO để tăng khả năng được tìm thấy." },
      { title: "Phát triển nội dung.", text: "Duy trì thông tin cập nhật, hữu ích và nhất quán với thương hiệu." },
      { title: "Mở rộng tiếp cận.", text: "Kết nối thương hiệu với khách hàng tiềm năng qua các kênh truyền thông số." },
    ],
    aiLabel: "AI theo nhu cầu doanh nghiệp",
    duo: {
      title: "Doanh nghiệp cần bắt đầu từ đâu?",
      lead: "Lựa chọn giải pháp phù hợp với mục tiêu hiện tại và mở rộng theo từng giai đoạn.",
      open: "Xem kỹ hơn",
    },
    final: {
      title: "Cùng xây dựng bước phát triển tiếp theo.",
      call: "Nhận tư vấn",
      callLine: "Chia sẻ nhu cầu và nhận đề xuất giải pháp từ Aegis.",
    },
  },
  en: {
    cta: "Talk to us",
    hero: {
      // Dòng tiêu đề và nút phụ theo chủ dự án / đề xuất v2 (2026-12-08); phần còn lại dịch từ bản tiếng Việt
      h1: ["Building digital assets.", "Creating lasting value."],
      lead: "Aegis brings together technology, artificial intelligence and marketing to build digital platforms your business can own, run efficiently and grow over the long term.",
      secondary: "Explore our solutions",
      assetLabel: "Explore each path.",
      modes: { own: "Web app", grow: "Web app + Marketing", amplify: "Marketing" },
      notes: {
        own: "Build only: a custom website, web app or admin app. Handed over with the source code and every account, and you run it from there.",
        grow: "Building on the technology foundation with SEO, content and marketing to grow your digital presence.",
        amplify: "You already have a website. Aegis runs social and content, with a campaign landing page included.",
      },
      seeMode: "Look closer",
    },
    storyTitle: ["Building is the starting point.", "Growing its value is the journey."],
    storyChips: { site: "Web app", marketing: "Marketing" },
    storyLegend: {
      flat: "A website that isn't developed further",
      asset: "A digital asset with continued investment",
      note: "Illustrates a growth model; not based on real data.",
    },
    milestones: [
      { title: "Launch.", text: "The website goes live on a complete technical foundation." },
      { title: "Handover.", text: "Assets and admin access are transferred within the project scope." },
      { title: "Search optimisation.", text: "An SEO foundation that makes you easier to find." },
      { title: "Content growth.", text: "Information kept current, useful and consistent with your brand." },
      { title: "Wider reach.", text: "Connecting your brand with potential customers across digital channels." },
    ],
    aiLabel: "AI built around your business",
    duo: {
      title: "Where should your business start?",
      lead: "Choose the solution that fits your current goals, then expand stage by stage.",
      open: "Look closer",
    },
    final: {
      title: "Let's build your next stage of growth.",
      call: "Talk to us",
      callLine: "Share your needs and get a proposed solution from Aegis.",
    },
  },
};
