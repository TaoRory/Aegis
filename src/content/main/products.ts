import type { SiteLang } from "./routes";

/**
 * Hai sản phẩm đang được đưa lên trước của bản 2.0:
 *   "webapp"     Web app và phần mềm làm riêng: website, app quản trị, tư vấn + thiết kế quy trình phần mềm rồi triển khai
 *   "marketing"  Marketing thuê ngoài, chạy theo tháng
 * ⚑ NHÁP: chủ dự án sẽ chỉnh sau. Viết lại 2026-12-06 theo góp ý "chữ còn giống AI, thiếu tính người và điểm chạm":
 * câu ngắn, nói bằng tình huống mà chủ doanh nghiệp gặp hằng ngày, không khẩu hiệu.
 *
 * Nguồn dữ kiện:
 * - Phạm vi web app (2026-12-06, chủ dự án): không dừng ở web app thông thường; nhận cả app quản trị, tư vấn và thiết kế
 *   quy trình phần mềm (workflow) phù hợp với doanh nghiệp rồi triển khai luôn.
 * - `touch` (các "điểm chạm") là VÍ DỤ MINH HOẠ phạm vi nhận làm, không phải dự án đã làm: trang có ghi rõ điều đó (`touch.note`).
 *   Không thêm tên khách, số liệu hay kết quả vào đây.
 * - Marketing: các đầu việc gom lại từ danh sách đã xác nhận ở src/content/demo2.ts (`services`: social + growth).
 *   "Ba mức theo tháng" và "ngân sách, công cụ do khách tự chi, Aegis tư vấn" là thông tin chủ dự án chốt 2026-12-05.
 *   KHÔNG ghi giá ở đây (repo công khai). Phạm vi từng mức chưa có nên trang chưa liệt kê từng mức.
 * - Danh sách bàn giao và các bước làm việc lấy từ demo2.ts (`own`, `process`), không chép sang đây.
 */
export type ProductId = "webapp" | "marketing";

export type TouchGroup = {
  /** Ai chạm vào phần mềm ở nhóm này */
  who: string;
  /** `moment`: chuyện đang xảy ra hằng ngày · `build`: thứ Aegis có thể xây cho chỗ đó */
  items: { moment: string; build: string }[];
};

type ProductCopy = {
  /** Tên đầy đủ (mục ở trang chủ, nhãn trên trang) */
  name: string;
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
  /** Lời dẫn sang sản phẩm còn lại */
  next: { title: string; link: string };
  /** Dòng dưới ô sản phẩm này ở lời mời cuối trang */
  finalLine: string;
};

export const productCopy: Record<SiteLang, Record<ProductId, ProductCopy>> = {
  vi: {
    webapp: {
      name: "Web app và phần mềm làm riêng",
      line: "Website, app quản trị, phần mềm theo đúng quy trình của bạn. Aegis tư vấn, thiết kế rồi triển khai luôn.",
      // Chủ dự án viết (2026-12-08), giữ nguyên câu chữ
      title: "Công nghệ được kiến tạo từ chính nhu cầu của doanh nghiệp.",
      lead: "Aegis kết hợp tư duy kiến trúc hệ thống và năng lực phát triển công nghệ để xây dựng những giải pháp số có tính ứng dụng cao, khả năng mở rộng linh hoạt và giá trị lâu dài cho doanh nghiệp.",
      touch: {
        title: "Một ngày của doanh nghiệp bạn, còn bao nhiêu chỗ đang làm bằng tay?",
        lead: "Vài ví dụ để bạn dễ hình dung. Thấy chỗ nào quen thì đó là chỗ nên bắt đầu.",
        note: "Đây là ví dụ về loại việc Aegis nhận làm, không phải danh sách dự án đã làm.",
        groups: [
          {
            who: "Chỗ khách hàng chạm vào",
            items: [
              { moment: "Khách muốn đặt lịch lúc 11 giờ đêm.", build: "Trang đặt lịch online. Khách tự chọn giờ, sáng ra đội bạn thấy lịch đã xếp sẵn." },
              { moment: "Khách hỏi giá rồi ngồi chờ.", build: "Form báo giá trên website. Yêu cầu về thẳng người phụ trách, kèm đủ thông tin để trả lời ngay." },
              { moment: "Khách nhắn hỏi đơn tới đâu rồi.", build: "Trang tra cứu đơn hoặc cổng khách hàng. Khách tự xem, nhân viên đỡ phải trả lời từng tin." },
            ],
          },
          {
            who: "Chỗ đội của bạn dùng mỗi ngày",
            items: [
              { moment: "Đơn chốt trên Zalo, rồi chép tay sang Excel.", build: "App quản lý đơn hàng. Nhập một lần, cả đội cùng thấy, ai sửa gì cũng có dấu vết." },
              { moment: "Xin duyệt chi, duyệt nghỉ qua tin nhắn.", build: "Quy trình duyệt trên phần mềm. Phiếu đang ở chỗ ai, duyệt chưa, nhìn là biết." },
              { moment: "Mỗi người giữ một file khách hàng.", build: "Một nơi chung để lưu khách, lịch sử trao đổi và việc cần làm tiếp." },
            ],
          },
          {
            who: "Chỗ bạn nhìn vào để quyết",
            items: [
              { moment: "Cuối tháng ngồi cộng số từ năm file.", build: "Bảng tổng hợp tự cập nhật từ dữ liệu đội bạn nhập hằng ngày." },
              { moment: "Không biết việc đang kẹt ở khâu nào.", build: "Bảng theo dõi tiến độ theo từng khâu, chỗ nào chậm là thấy." },
            ],
          },
        ],
      },
      scopeTitle: "Aegis nhận làm gì",
      scope: [
        { name: "Website và web app.", text: "Website doanh nghiệp, website sự kiện, web app có cơ sở dữ liệu, thu thập thông tin và phân quyền theo phạm vi dự án." },
        { name: "App quản trị nội bộ.", text: "Quản lý đơn hàng, khách hàng, lịch hẹn, kho, công việc. Làm theo cách đội bạn đang làm, không bắt đội bạn đổi theo phần mềm." },
        { name: "Tư vấn và thiết kế quy trình.", text: "Aegis vẽ lại quy trình cùng bạn, chỉ ra khâu nào nên đưa lên phần mềm và khâu nào chưa cần. Có lúc dùng công cụ sẵn có là đủ, không phải lúc nào cũng xây mới." },
        { name: "Triển khai và bàn giao.", text: "Xây, hướng dẫn đội bạn dùng rồi bàn giao: mã nguồn, tên miền, hosting, tài liệu và quyền quản trị." },
      ],
      block: {
        label: "“Của riêng bạn” nghĩa là gì",
        title: "Bàn giao toàn bộ quyền sở hữu cho Quý Doanh Nghiệp.",
        listLabel: "Bạn nhận được",
      },
      stepsTitle: "Từ tin nhắn đầu tiên tới lúc bàn giao",
      next: { title: "Phần mềm chạy rồi, giờ cần thêm người biết tới?", link: "Xem Marketing thuê ngoài" },
      finalLine: "Website, app quản trị, phần mềm theo quy trình của bạn.",
    },
    marketing: {
      name: "Marketing thuê ngoài",
      line: "Một đội lo SEO, nội dung và mạng xã hội cho bạn mỗi tháng. Cuối tháng có báo cáo.",
      title: "Marketing đều tay mỗi tháng, bạn không phải tuyển cả phòng.",
      lead: "Đăng hăng được vài tuần rồi im, vì ai cũng bận việc chính. Nghe quen không? Aegis nhận phần đó: lên kế hoạch, làm nội dung, đăng đúng lịch, cuối tháng báo cáo cho bạn.",
      scopeTitle: "Aegis lo những gì",
      scope: [
        { name: "Lên kế hoạch.", text: "Chiến lược kênh và nội dung, lịch đăng cho cả tháng, giọng thương hiệu và hướng dẫn hình ảnh để bài nào cũng ra chất của bạn." },
        { name: "Làm và đăng.", text: "Sản xuất nội dung, đăng trên các nền tảng bạn chọn. Có chiến dịch thì làm thêm landing page." },
        { name: "Để khách tìm thấy.", text: "Thiết lập SEO, kế hoạch từ khóa, tối ưu trên trang, cập nhật và chăm sóc website đều đặn." },
        { name: "Báo cáo.", text: "Mỗi tháng một báo cáo, để bạn biết tháng đó đã làm gì và tháng sau định làm gì." },
      ],
      fit: {
        title: "Bạn có thấy quen không",
        items: ["Kênh có rồi nhưng đăng lúc có lúc không.", "Sản phẩm ổn rồi, giờ cần người biết tới một cách đều đặn.", "Bạn muốn có người làm marketing mà chưa muốn tuyển thêm."],
      },
      block: {
        label: "Tiền quảng cáo ai trả?",
        title: "Ngân sách quảng cáo, SEO và công cụ là của bạn, bạn tự quyết và tự chi. Aegis góp ý nên chi bao nhiêu, vào đâu.",
        text: "Có ba mức đồng hành theo tháng. Nghe bài toán của bạn xong, Aegis sẽ đề xuất mức vừa.",
      },
      stepsTitle: "Bắt đầu thế nào",
      next: { title: "Chưa có website đủ tốt để dẫn khách về?", link: "Xem Web app và phần mềm làm riêng" },
      finalLine: "SEO, nội dung và mạng xã hội, đều tay mỗi tháng.",
    },
  },
  en: {
    webapp: {
      name: "Web apps & custom software",
      line: "Websites, admin apps, software shaped around your process. One team advises, designs and rolls it out.",
      // Dịch từ bản tiếng Việt do chủ dự án viết (2026-12-08)
      title: "Technology built from your business's own needs.",
      lead: "Aegis combines systems-architecture thinking with hands-on engineering to build digital solutions that are genuinely useful, scale flexibly and deliver lasting value to your business.",
      touch: {
        title: "How much of your business day still runs by hand?",
        lead: "A few examples to make it concrete. If one feels familiar, that's the place to start.",
        note: "These are examples of the kind of work Aegis takes on, not a list of past projects.",
        groups: [
          {
            who: "Where customers touch your business",
            items: [
              { moment: "A customer wants to book at 11 p.m.", build: "An online booking page. They pick a slot, and your team finds the schedule filled in the next morning." },
              { moment: "A customer asks for a price, then waits.", build: "A quote form on your site. The request goes straight to the right person, with enough detail to answer at once." },
              { moment: "A customer messages to ask where their order is.", build: "An order lookup or a customer portal. They check for themselves, and your staff answer fewer messages." },
            ],
          },
          {
            who: "What your team uses every day",
            items: [
              { moment: "Orders are agreed in chat, then typed into a spreadsheet.", build: "An order app. Enter it once, the whole team sees it, and every change leaves a trace." },
              { moment: "Expenses and leave get approved over messages.", build: "An approval flow in software. Who has the request and whether it's signed off, visible at a glance." },
              { moment: "Everyone keeps their own customer file.", build: "One shared place for customers, past conversations and next steps." },
            ],
          },
          {
            who: "What you look at to decide",
            items: [
              { moment: "Month-end means adding up five files.", build: "A summary that updates itself from what your team enters each day." },
              { moment: "You can't tell which step the work is stuck at.", build: "A progress board by stage, so the slow spot shows." },
            ],
          },
        ],
      },
      scopeTitle: "What Aegis takes on",
      scope: [
        { name: "Websites and web apps.", text: "Company websites, event websites, web apps with a database, data collection and role-based access, as the project scope requires." },
        { name: "Internal admin apps.", text: "Orders, customers, appointments, stock, tasks. Built around how your team already works, so the team doesn't have to bend to the software." },
        { name: "Process advice and design.", text: "Aegis redraws the process with you and points out which steps belong in software and which don't yet. Sometimes an existing tool is enough, and building new isn't always the answer." },
        { name: "Rollout and handover.", text: "We build it, show your team how to use it, then hand over the source code, domain, hosting, documentation and admin access." },
      ],
      block: {
        label: "What “yours” means",
        title: "Full ownership, handed over to your business.",
        listLabel: "What you receive",
      },
      stepsTitle: "From the first message to handover",
      next: { title: "Software's running. Now you need more people to know about you?", link: "See Marketing outsourcing" },
      finalLine: "Websites, admin apps, software shaped around your process.",
    },
    marketing: {
      name: "Marketing outsourcing",
      line: "One team handles your SEO, content and social each month. A report lands at month-end.",
      title: "Steady marketing every month, without hiring a department.",
      lead: "Posting hard for a few weeks, then silence, because everyone is busy with the real job. Sound familiar? Aegis takes that part on: the plan, the content, publishing on schedule, and a report to you at month-end.",
      scopeTitle: "What Aegis takes care of",
      scope: [
        { name: "Planning.", text: "Channel and content strategy, the month's posting calendar, and a brand voice and visual guide so every post looks and sounds like you." },
        { name: "Making and publishing.", text: "Content produced and published on the platforms you choose. When there's a campaign, a landing page comes with it." },
        { name: "Getting found.", text: "SEO setup, a keyword plan, on-page optimisation, and regular updates and care for your website." },
        { name: "Reporting.", text: "One report a month, so you know what was done and what's planned next." },
      ],
      fit: {
        title: "Does this sound familiar",
        items: ["The channels exist, but posts come and go.", "The product is solid. Now it needs people to hear about it, steadily.", "You want someone doing marketing, but aren't ready to hire."],
      },
      block: {
        label: "Who pays for the ads?",
        title: "Your ad budget, SEO budget and tools are yours to decide and pay for. Aegis advises how much to spend, and where.",
        text: "There are three monthly levels. Once we've heard what you need, Aegis recommends the one that fits.",
      },
      stepsTitle: "How to start",
      next: { title: "No website good enough to send customers to yet?", link: "See Web apps & custom software" },
      finalLine: "SEO, content and social, steadily, every month.",
    },
  },
};
