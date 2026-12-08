import type { SiteLang } from "./routes";

/**
 * Hai sản phẩm đang được đưa lên trước của bản 2.0:
 *   "webapp"     Web app và phần mềm làm riêng: website, app quản trị, tư vấn + thiết kế quy trình phần mềm rồi triển khai
 *   "marketing"  Marketing thuê ngoài, chạy theo tháng
 * Chữ hiện tại theo đề xuất chuẩn hoá nội dung v2 của chủ dự án (feedbacks/, 2026-12-08): nói về kết quả (quyền làm chủ,
 * hiệu quả vận hành, khả năng mở rộng) thay cho đầu việc; tên hiển thị đổi thành "Giải pháp công nghệ" và "Marketing & Tăng trưởng"
 * (địa chỉ trang giữ nguyên). Bản tiếng Anh: tiêu đề theo đề xuất, phần còn lại dịch từ bản tiếng Việt.
 *
 * Nguồn dữ kiện:
 * - Phạm vi web app (2026-12-06, chủ dự án): không dừng ở web app thông thường; nhận cả app quản trị, tư vấn và thiết kế
 *   quy trình phần mềm (workflow) phù hợp với doanh nghiệp rồi triển khai luôn.
 * - `touch` (các "điểm chạm") là VÍ DỤ MINH HOẠ phạm vi nhận làm, không phải dự án đã làm: trang có ghi rõ điều đó (`touch.note`).
 *   Không thêm tên khách, số liệu hay kết quả vào đây.
 * - Marketing: các đầu việc gom lại từ danh sách đã xác nhận ở src/content/demo2.ts (`services`: social + growth).
 *   "Ba mức theo tháng" và "ngân sách, công cụ do khách tự chi, Aegis tư vấn" là thông tin chủ dự án chốt 2026-12-05.
 *   KHÔNG ghi giá ở đây (repo công khai). Phạm vi từng mức chưa có nên trang chưa liệt kê từng mức.
 * - Danh sách bàn giao lấy từ demo2.ts (`own`), không chép sang đây.
 */
export type ProductId = "webapp" | "marketing";

export type TouchGroup = {
  /** Ai chạm vào phần mềm ở nhóm này */
  who: string;
  /** `moment`: chuyện đang xảy ra hằng ngày · `build`: thứ Aegis có thể xây cho chỗ đó */
  items: { moment: string; build: string }[];
};

type ProductCopy = {
  /** Tên hiển thị (ô ở trang chủ, chân trang, lời mời cuối trang) */
  name: string;
  /** Nhãn nhỏ trên tiêu đề trang; bỏ trống thì dùng `name` */
  label?: string;
  /** Một dòng dưới tên ở trang chủ */
  line: string;
  /** Tiêu đề trang */
  title: string;
  lead: string;
  /** Các điểm chạm của doanh nghiệp (chỉ web app) */
  touch?: { title: string; lead: string; note: string; groups: TouchGroup[] };
  scopeTitle: string;
  scope: { name: string; text: string }[];
  /** "Bạn có thấy quen không" (chỉ marketing; ở web app, các điểm chạm đã giữ vai trò này) */
  fit?: { title: string; items: string[] };
  /** Khối nhấn giữa trang */
  block: { label: string; title: string; text?: string; listLabel?: string };
  stepsTitle: string;
  steps: { title: string; text: string }[];
  /** Lời dẫn sang sản phẩm còn lại */
  next: { title: string; link: string };
  /** Dòng dưới ô sản phẩm này ở lời mời cuối trang */
  finalLine: string;
};

export const productCopy: Record<SiteLang, Record<ProductId, ProductCopy>> = {
  vi: {
    webapp: {
      name: "Giải pháp công nghệ",
      label: "Giải pháp công nghệ & phát triển phần mềm",
      line: "Website, phần mềm quản trị và các giải pháp số được thiết kế theo nhu cầu vận hành của doanh nghiệp.",
      // Chủ dự án viết (2026-12-08), giữ nguyên câu chữ
      title: "Công nghệ được kiến tạo từ chính nhu cầu của doanh nghiệp.",
      lead: "Từ tư vấn kiến trúc hệ thống đến phát triển phần mềm, Aegis xây dựng các giải pháp phù hợp với nhu cầu vận hành, dễ mở rộng và tạo giá trị lâu dài.",
      touch: {
        title: "Công nghệ có thể cải thiện vận hành ở đâu?",
        lead: "Khám phá những tình huống ứng dụng thực tế trong hành trình khách hàng, quản trị nội bộ và ra quyết định.",
        note: "Các tình huống trên minh họa phạm vi giải pháp, không phải danh sách dự án đã triển khai.",
        groups: [
          {
            who: "Trải nghiệm khách hàng",
            items: [
              { moment: "Đặt lịch trực tuyến", build: "Khách hàng chủ động chọn lịch, đội ngũ dễ dàng quản lý lịch hẹn." },
              { moment: "Tiếp nhận yêu cầu", build: "Tập trung thông tin báo giá và chuyển đến đúng người phụ trách." },
              { moment: "Tra cứu đơn hàng", build: "Khách hàng chủ động theo dõi trạng thái." },
            ],
          },
          {
            who: "Vận hành nội bộ",
            items: [
              { moment: "Quản lý đơn hàng", build: "Đồng bộ thông tin và lịch sử thay đổi trên một hệ thống." },
              { moment: "Phê duyệt nội bộ", build: "Theo dõi trạng thái và trách nhiệm ở từng bước." },
              { moment: "Quản lý khách hàng", build: "Tập trung dữ liệu và lịch sử tương tác." },
            ],
          },
          {
            who: "Quản trị & ra quyết định",
            items: [
              { moment: "Báo cáo tự động", build: "Tổng hợp dữ liệu vận hành thành báo cáo cập nhật." },
              { moment: "Theo dõi tiến độ", build: "Nhận diện điểm nghẽn theo từng giai đoạn." },
            ],
          },
        ],
      },
      scopeTitle: "Giải pháp công nghệ của Aegis",
      scope: [
        { name: "Website & ứng dụng web.", text: "Phát triển website doanh nghiệp, website sự kiện và ứng dụng web tích hợp cơ sở dữ liệu, thu thập thông tin và phân quyền theo nhu cầu." },
        { name: "Phần mềm quản trị nội bộ.", text: "Giải pháp quản lý đơn hàng, khách hàng, lịch hẹn, kho và công việc, phù hợp với quy trình vận hành đã thống nhất." },
        { name: "Tư vấn & thiết kế quy trình.", text: "Đánh giá hiện trạng, xác định cơ hội tối ưu và lựa chọn giải pháp phù hợp, từ công cụ sẵn có đến hệ thống phát triển riêng." },
        { name: "Triển khai & chuyển giao.", text: "Phát triển, hướng dẫn sử dụng và bàn giao các tài sản, tài liệu và quyền quản trị theo phạm vi thống nhất." },
      ],
      block: {
        label: "“Của riêng bạn” nghĩa là gì",
        title: "Doanh nghiệp làm chủ nền tảng số.",
        text: "Aegis chuyển giao mã nguồn, tên miền, tài khoản hosting, tài liệu và quyền quản trị theo phạm vi dự án.",
        listLabel: "Bạn nhận được",
      },
      stepsTitle: "Từ tư vấn đến triển khai và chuyển giao",
      steps: [
        { title: "Khảo sát nhu cầu.", text: "Tiếp nhận thông tin, làm rõ mục tiêu và đề xuất hướng giải quyết." },
        { title: "Thống nhất phạm vi.", text: "Xác định yêu cầu, kế hoạch và tiến độ trước khi triển khai." },
        { title: "Thiết kế & triển khai.", text: "Phát triển theo phạm vi đã thống nhất và cập nhật tiến độ trong suốt dự án." },
        { title: "Chuyển giao & vận hành.", text: "Bàn giao hệ thống, tài liệu và quyền quản trị để doanh nghiệp chủ động sử dụng." },
      ],
      next: { title: "Mở rộng giá trị nền tảng số với Marketing & Tăng trưởng.", link: "Xem Marketing & Tăng trưởng" },
      finalLine: "Website, phần mềm quản trị và giải pháp số theo nhu cầu vận hành.",
    },
    marketing: {
      name: "Marketing & Tăng trưởng",
      line: "Phát triển thương hiệu và tiếp cận khách hàng thông qua chiến lược nội dung, SEO và các kênh truyền thông số.",
      title: "Xây dựng thương hiệu. Thúc đẩy tăng trưởng.",
      lead: "Aegis đồng hành như một đội ngũ marketing mở rộng của doanh nghiệp, kết hợp chiến lược, nội dung, SEO và triển khai trên các kênh số để phát triển thương hiệu, tiếp cận khách hàng và tối ưu hiệu quả theo thời gian.",
      scopeTitle: "Giải pháp marketing của Aegis",
      scope: [
        { name: "Chiến lược & kế hoạch.", text: "Xác định định hướng kênh, kế hoạch nội dung, giọng thương hiệu và phong cách hình ảnh nhất quán." },
        { name: "Sản xuất & phân phối nội dung.", text: "Phát triển nội dung và triển khai trên các nền tảng đã thống nhất; xây dựng landing page theo phạm vi chiến dịch." },
        { name: "SEO & hiện diện số.", text: "Xây dựng kế hoạch từ khóa, tối ưu website và duy trì nội dung phù hợp." },
        { name: "Đo lường & định hướng.", text: "Tổng hợp kết quả triển khai hằng tháng, đánh giá hiệu quả và đề xuất kế hoạch tiếp theo." },
      ],
      fit: {
        title: "Khi nào doanh nghiệp cần một đối tác marketing?",
        items: [
          "Cần duy trì hoạt động truyền thông nhất quán.",
          "Muốn mở rộng tiếp cận và phát triển thương hiệu.",
          "Cần năng lực marketing nhưng chưa muốn mở rộng đội ngũ nội bộ.",
        ],
      },
      block: {
        label: "Minh bạch ngân sách & phạm vi",
        title: "Doanh nghiệp chủ động quyết định và chi trả ngân sách quảng cáo, SEO và công cụ. Aegis tư vấn phân bổ phù hợp với mục tiêu.",
        text: "Ba gói đồng hành hằng tháng được đề xuất dựa trên nhu cầu và phạm vi triển khai.",
      },
      stepsTitle: "Bắt đầu thế nào",
      // Tên ba bước theo đề xuất v2; mô tả lấy từ các câu đã duyệt ở trên (bước 1 của web app, mục "Đo lường & định hướng")
      steps: [
        { title: "Khảo sát mục tiêu.", text: "Tiếp nhận thông tin, làm rõ mục tiêu và đề xuất hướng giải quyết." },
        { title: "Thống nhất chiến lược và phạm vi.", text: "Xác định kênh, kế hoạch nội dung và tiến độ trước khi triển khai." },
        { title: "Triển khai, đo lường và đề xuất tối ưu theo tháng.", text: "Tổng hợp kết quả triển khai hằng tháng, đánh giá hiệu quả và đề xuất kế hoạch tiếp theo." },
      ],
      next: { title: "Hoàn thiện nền tảng công nghệ để hỗ trợ chiến lược tăng trưởng.", link: "Xem Giải pháp công nghệ" },
      finalLine: "Chiến lược nội dung, SEO và các kênh truyền thông số.",
    },
  },
  en: {
    webapp: {
      name: "Digital Engineering",
      label: "Digital engineering & software development",
      line: "Websites, management software and digital solutions designed around how your business operates.",
      // Tiêu đề theo đề xuất v2 (2026-12-08)
      title: "Technology built around your business.",
      lead: "From systems-architecture advice to software development, Aegis builds solutions that fit how you operate, scale easily and create lasting value.",
      touch: {
        title: "Where can technology improve your operations?",
        lead: "Real-world use cases across the customer journey, internal operations and decision-making.",
        note: "These use cases illustrate the scope of our solutions; they are not a list of delivered projects.",
        groups: [
          {
            who: "Customer experience",
            items: [
              { moment: "Online booking", build: "Customers choose their own slot, and your team manages appointments with ease." },
              { moment: "Request intake", build: "Quote requests gathered in one place and routed to the right person." },
              { moment: "Order tracking", build: "Customers check the status for themselves." },
            ],
          },
          {
            who: "Internal operations",
            items: [
              { moment: "Order management", build: "Order details and change history kept in sync in one system." },
              { moment: "Internal approvals", build: "Status and responsibility tracked at every step." },
              { moment: "Customer management", build: "Customer data and interaction history in one place." },
            ],
          },
          {
            who: "Management & decision-making",
            items: [
              { moment: "Automated reports", build: "Operating data compiled into up-to-date reports." },
              { moment: "Progress tracking", build: "Bottlenecks spotted at every stage." },
            ],
          },
        ],
      },
      scopeTitle: "Aegis technology solutions",
      scope: [
        { name: "Websites & web apps.", text: "Company websites, event websites and web apps with a database, data collection and role-based access as needed." },
        { name: "Internal management software.", text: "Solutions for orders, customers, appointments, stock and tasks, fitted to the operating process agreed with you." },
        { name: "Process advice & design.", text: "Assessing where you are, finding room to improve and choosing the right solution, from existing tools to a custom-built system." },
        { name: "Rollout & handover.", text: "Development, user training and handover of assets, documentation and admin access within the agreed scope." },
      ],
      block: {
        label: "What “yours” means",
        title: "Your business owns its digital platform.",
        text: "Aegis transfers the source code, domain, hosting account, documentation and admin access within the project scope.",
        listLabel: "What you receive",
      },
      stepsTitle: "From advice to rollout and handover",
      steps: [
        { title: "Needs assessment.", text: "We take in your information, clarify your goals and propose a way forward." },
        { title: "Agreed scope.", text: "Requirements, plan and timeline are set before work begins." },
        { title: "Design & build.", text: "Development within the agreed scope, with progress updates throughout the project." },
        { title: "Handover & operation.", text: "The system, documentation and admin access are handed over so your business can run it independently." },
      ],
      next: { title: "Extend the value of your digital platform with Marketing & Growth.", link: "See Marketing & Growth" },
      finalLine: "Websites, management software and digital solutions built around how you operate.",
    },
    marketing: {
      name: "Marketing & Growth",
      line: "Build your brand and reach customers through content strategy, SEO and digital channels.",
      // Tiêu đề theo đề xuất v2 (2026-12-08)
      title: "Build your brand. Drive sustainable growth.",
      lead: "Aegis works as an extension of your marketing team, combining strategy, content, SEO and execution across digital channels to grow your brand, reach customers and improve results over time.",
      scopeTitle: "Aegis marketing solutions",
      scope: [
        { name: "Strategy & planning.", text: "Channel direction, a content plan, and a consistent brand voice and visual style." },
        { name: "Content production & distribution.", text: "Content developed and published on the agreed platforms, plus landing pages within the campaign scope." },
        { name: "SEO & digital presence.", text: "A keyword plan, website optimisation and well-maintained content." },
        { name: "Measurement & direction.", text: "Monthly results compiled and assessed, with a proposed plan for the month ahead." },
      ],
      fit: {
        title: "When does a business need a marketing partner?",
        items: [
          "You need consistent communication, month after month.",
          "You want to widen your reach and grow your brand.",
          "You need marketing capability without growing the in-house team yet.",
        ],
      },
      block: {
        label: "Transparent budget & scope",
        title: "Your business decides on and pays for advertising, SEO and tools directly. Aegis advises on allocating them to your goals.",
        text: "Three monthly engagement levels are proposed based on your needs and the scope of work.",
      },
      stepsTitle: "How to start",
      steps: [
        { title: "Goal assessment.", text: "We take in your information, clarify your goals and propose a way forward." },
        { title: "Agreed strategy and scope.", text: "Channels, content plan and timeline are set before work begins." },
        { title: "Monthly execution, measurement and optimisation.", text: "Monthly results compiled and assessed, with a proposed plan for the month ahead." },
      ],
      next: { title: "Complete your technology foundation to support your growth strategy.", link: "See Digital Engineering" },
      finalLine: "Content strategy, SEO and digital channels.",
    },
  },
};
