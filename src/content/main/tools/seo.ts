import type { SeoBand, SeoCheckId, SeoDeepId, SeoGroupId, SeoLevel } from "@/lib/tools/seo/score";

import type { SiteLang } from "../routes";

/**
 * Chữ của công cụ "Kiểm tra website" (kiểm tra SEO một trang, đề xuất phễu 2026-12-12, mục B2 và B3).
 * ⚑ NHÁP: do Claude soạn, chờ chủ dự án chỉnh. Mỗi phép kiểm có tên, lý do và cách xử lý; khoá theo mã của hợp đồng public-check-v2.
 * Cách chấm nằm ở src/lib/tools/seo/score.ts (cùng công thức với công cụ SEO của Aegis). Không hứa thứ hạng, không suy kết quả một trang ra cả website.
 * Ngưỡng tốc độ (LCP, INP, CLS, điểm Lighthouse) là ngưỡng Google công bố. Khối "phân tích chuyên sâu" chỉ kể những gì công cụ SEO của Aegis
 * thật sự đo (registry của công cụ), không có số liệu, không nói giá.
 */
export type SeoCheckCopy = { name: string; why: string; fix: string };

export type SeoCopy = {
  form: { label: string; placeholder: string; hint: string; submit: string; checking: string; checkingNote: string };
  errors: Record<"INVALID_URL" | "FORBIDDEN_TARGET" | "RATE_LIMITED" | "NOT_CONFIGURED" | "BUSY" | "UPSTREAM" | "BAD_REQUEST" | "NETWORK", string>;
  retry: string;
  result: {
    page: string;
    /** {d} = ngày giờ kiểm tra */
    checkedAt: string;
    redirected: string;
    partial: string;
    unreadable: string;
    reasons: Record<string, string>;
    reasonFallback: string;
    groupsTitle: string;
    /** {m} đã đo, {t} tổng */
    measured: string;
    notMeasured: string;
    topTitle: string;
    restTitle: string;
    /** {n} = số phép kiểm đạt */
    passed: string;
    clean: string;
    cleanNext: string;
    why: string;
    fix: string;
    selfFix: string;
    needsDev: string;
    evidence: string;
    /** {s} đã thử, {t} tổng liên kết nội bộ */
    links: string;
    unmeasuredTitle: string;
    scope: string;
    overviewTitle: string;
    bands: Record<SeoBand, string>;
    /** {e} lỗi, {w} nên sửa, {n} lưu ý */
    counts: string;
    groupLocked: string;
    /** Ghi chú nguồn điểm: do công cụ tính, hoặc website tính lại cùng công thức */
    scoredBy: { tool: string; local: string };
    checklistTitle: string;
    checklistLead: string;
    status: { pass: string; fail: string; unmeasured: string };
    speed: {
      title: string;
      lead: string;
      mobile: string;
      desktop: string;
      perf: string;
      lcp: string;
      inp: string;
      cls: string;
      rating: { good: string; needs: string; poor: string };
      field: string;
      lab: string;
      none: string;
      /** {s} = số giây */
      seconds: string;
      /** {ms} = số mili giây */
      ms: string;
    };
  };
  deep: { title: string; lead: string; cta: string; covers: string; items: Record<SeoDeepId, { title: string; body: string; covers: string[] }>; bookingTitle: string };
  levels: Record<SeoLevel, string>;
  groups: Record<SeoGroupId, string>;
  evidence: Record<string, string>;
  criteria: string[];
  checks: Record<SeoCheckId, SeoCheckCopy>;
};

export const seoCopy: Record<SiteLang, SeoCopy> = {
  vi: {
    form: {
      label: "Địa chỉ trang cần kiểm tra",
      placeholder: "tencongty.vn/san-pham",
      hint: "Chỉ nhận trang công khai. Aegis mở trang này một lần từ máy chủ của mình để đọc, không đăng nhập và không thay đổi gì trên website.",
      submit: "Kiểm tra website",
      checking: "Đang kiểm tra…",
      checkingNote: "Có thể mất tới một phút, vì công cụ đo cả tốc độ tải trang.",
    },
    errors: {
      INVALID_URL: "Địa chỉ chưa đúng. Vui lòng nhập địa chỉ một trang công khai, ví dụ tencongty.vn.",
      FORBIDDEN_TARGET: "Công cụ không kiểm tra được địa chỉ này. Chỉ nhận trang công khai trên Internet.",
      RATE_LIMITED: "Bạn đã kiểm tra nhiều lần trong thời gian ngắn. Vui lòng thử lại sau ít phút.",
      NOT_CONFIGURED: "Công cụ kiểm tra đang tạm ngưng. Vui lòng quay lại sau.",
      BUSY: "Công cụ đang phục vụ nhiều lượt kiểm tra. Vui lòng thử lại sau ít phút.",
      UPSTREAM: "Chưa kiểm tra được trang này. Vui lòng thử lại sau.",
      BAD_REQUEST: "Yêu cầu không hợp lệ. Vui lòng tải lại trang và thử lại.",
      NETWORK: "Không kết nối được tới máy chủ. Vui lòng kiểm tra mạng và thử lại.",
    },
    retry: "Thử lại",
    result: {
      page: "Trang đã kiểm tra",
      checkedAt: "Kiểm tra lúc {d}",
      redirected: "Địa chỉ đã nhập chuyển hướng tới",
      partial: "Kết quả một phần: một số phép kiểm chưa đo được ở lần này.",
      unreadable: "Công cụ chưa đọc được trang này nên không chấm điểm.",
      reasons: {
        blocked_by_robots: "Tệp robots.txt của website không cho phép công cụ đọc trang này.",
        http_error: "Máy chủ của website trả về mã lỗi.",
        timeout: "Website phản hồi quá chậm.",
        not_html: "Địa chỉ này không phải một trang HTML.",
        too_large: "Trang quá nặng để đọc trong giới hạn của công cụ.",
        dns: "Không tìm thấy tên miền này.",
        connect: "Không kết nối được tới website.",
        too_many_redirects: "Trang chuyển hướng quá nhiều lần.",
        js_shell: "Nội dung của trang được dựng bằng JavaScript trên trình duyệt, nên các phép kiểm về nội dung chưa đo được.",
        time_budget: "Hết thời gian cho phép trước khi chạy xong mọi phép kiểm.",
      },
      reasonFallback: "Chưa xác định được nguyên nhân.",
      groupsTitle: "Điểm theo nhóm",
      measured: "Đã đo {m} trên {t} phép kiểm",
      notMeasured: "Chưa đo",
      topTitle: "Việc nên làm trước",
      restTitle: "Các phát hiện khác",
      passed: "{n} phép kiểm đã đạt.",
      clean: "Trang đạt các phép kiểm đã đo.",
      cleanNext: "Nên kiểm tra lại sau mỗi lần thay đổi lớn về nội dung hoặc cấu trúc trang.",
      why: "Vì sao quan trọng",
      fix: "Cách xử lý",
      selfFix: "Có thể tự sửa",
      needsDev: "Cần người phụ trách kỹ thuật",
      evidence: "Bằng chứng",
      links: "Đã thử {s} trên {t} liên kết nội bộ của trang.",
      unmeasuredTitle: "Chưa đo được ở lần này",
      scope: "Kết quả áp dụng cho một trang ở thời điểm kiểm tra. Điểm này không đại diện cho toàn bộ website và không dự đoán thứ hạng trên Google.",
      overviewTitle: "Tổng quan",
      bands: { good: "Tốt", warn: "Cần cải thiện", bad: "Yếu" },
      counts: "{e} lỗi · {w} nên sửa · {n} lưu ý",
      groupLocked: "Cần quét cả website",
      scoredBy: { tool: "Điểm do công cụ SEO của Aegis chấm, cùng công thức với bản quét đầy đủ.", local: "Điểm tính theo cùng công thức với công cụ SEO của Aegis." },
      checklistTitle: "Chi tiết từng hạng mục",
      checklistLead: "Mọi phép kiểm đã chạy trên trang này, theo nhóm. Mở từng mục chưa đạt để xem lý do và cách xử lý.",
      status: { pass: "Đạt", fail: "Chưa đạt", unmeasured: "Chưa đo" },
      speed: {
        title: "Tốc độ tải trang",
        lead: "Đo bằng Google PageSpeed Insights. Điểm tổng chỉ tính số đo trên điện thoại.",
        mobile: "Điện thoại",
        desktop: "Máy tính",
        perf: "Điểm hiệu suất",
        lcp: "Nội dung chính hiện ra (LCP)",
        inp: "Phản hồi khi bấm (INP)",
        cls: "Độ ổn định bố cục (CLS)",
        rating: { good: "Tốt", needs: "Cần cải thiện", poor: "Kém" },
        field: "Số đo từ người dùng thật của Chrome",
        lab: "Số đo trong môi trường thử",
        none: "Chưa có số đo",
        seconds: "{s} giây",
        ms: "{ms} mili giây",
      },
    },
    deep: {
      title: "Phân tích chuyên sâu",
      lead: "Bản miễn phí đọc một trang. Các phần dưới đây cần quét cả website hoặc cần quyền vào dữ liệu của doanh nghiệp, nên Aegis làm trong buổi tư vấn.",
      cta: "Nhận phân tích này",
      covers: "Gồm",
      items: {
        site: {
          title: "Quét toàn bộ website",
          body: "Những lỗi chỉ thấy khi so nhiều trang với nhau.",
          covers: ["Tiêu đề, mô tả và nội dung trùng nhau giữa các trang", "Trang không có liên kết nào trỏ tới, trang nằm quá sâu", "Liên kết hỏng trên mọi trang, kể cả liên kết ra ngoài", "Trang trong sitemap bị chặn, bị lỗi hoặc gắn noindex"],
        },
        authority: {
          title: "Uy tín và backlink",
          body: "Website được các website khác nhắc tới và trỏ về ra sao.",
          covers: ["Số tên miền trỏ về website", "Liên kết đã đặt bị gỡ hoặc bị đổi sang nofollow", "Thông tin tác giả trên các bài viết"],
        },
        keywords: {
          title: "Từ khoá và trang đích",
          body: "Khách hàng tìm gì, và website đã có trang trả lời chưa.",
          covers: ["Nhóm từ khoá theo ngành và theo sản phẩm", "Cụm từ khoá chưa có trang đích phù hợp"],
        },
        measurement: {
          title: "Search Console và GA4",
          body: "Dữ liệu thật từ Google về website, cần doanh nghiệp cấp quyền xem.",
          covers: ["Trang quan trọng đã được Google lập chỉ mục chưa", "GA4 đã ghi nhận sự kiện chuyển đổi chưa", "Mã đo lường có trên mọi trang không"],
        },
      },
      bookingTitle: "Đặt lịch phân tích: {t}",
    },
    levels: { blocker: "Lỗi chặn", error: "Lỗi", warning: "Nên sửa", note: "Lưu ý" },
    groups: { crawl: "Thu thập và lập chỉ mục", onpage: "On-page", performance: "Hiệu suất và trải nghiệm", content: "Nội dung", structure: "Cấu trúc và liên kết nội bộ", authority: "Uy tín", measurement: "Đo lường và chuyển đổi" },
    evidence: {
      status: "Mã trạng thái",
      error: "Lỗi",
      chain: "Chuỗi chuyển hướng",
      final: "Địa chỉ cuối",
      robots: "Thẻ robots",
      canonical: "Canonical",
      canonicals: "Các thẻ canonical",
      title: "Tiêu đề",
      length: "Số ký tự",
      h1: "H1",
      at: "Vị trí",
      count: "Số lượng",
      total: "Tổng số",
      examples: "Ví dụ",
      reasons: "Lý do",
      blocks: "Khối dữ liệu",
      invalid: "Giá trị sai",
      selfReference: "Thiếu thẻ trỏ về chính trang",
      ogTitle: "Thiếu og:title",
      ogImage: "Thiếu og:image",
      ms: "Thời gian phản hồi (ms)",
      kb: "Dung lượng (KB)",
      words: "Số từ",
      min: "Mức tối thiểu",
      broken: "Liên kết hỏng",
      links: "Liên kết",
      sampled: "Số liên kết đã thử",
      tried: "Đã thử",
      blocked: "Bị chặn",
      agent: "Trình thu thập",
      lcp_ms: "LCP (mili giây)",
      cls: "CLS",
      inp_ms: "INP (mili giây)",
      score: "Điểm hiệu suất",
      other_tools: "Công cụ đo khác tìm thấy",
      months: "Số tháng chưa cập nhật",
      date: "Ngày",
      about: "Chưa thấy liên kết tới trang Giới thiệu",
      contact: "Chưa thấy liên kết tới trang Liên hệ",
      reason: "Lý do",
    },
    criteria: [
      "Điểm do công cụ SEO của Aegis chấm, cùng công thức với bản quét đầy đủ, trên các phép kiểm chạy được với một trang.",
      "Bảy nhóm, tổng trọng số 100: thu thập và lập chỉ mục 20, on-page 20, hiệu suất 15, nội dung 15, cấu trúc 10, uy tín 10, đo lường 10.",
      "Mỗi phép kiểm có một mức: lỗi tính hệ số 3, nên sửa hệ số 2, lưu ý chỉ hiển thị và không trừ điểm. Điểm nhóm = 100 × (1 − phần hệ số dính lỗi trên tổng hệ số đã đo).",
      "Lỗi chặn (trang bị robots.txt chặn, trang chủ gắn noindex, website không dùng HTTPS): điểm nhóm đó tối đa 40, điểm tổng tối đa 60.",
      "Nhóm chưa đo được thì không tính. Điểm tổng chỉ hiển thị khi đo được từ 70% trọng số. Trang không đọc được thì không chấm điểm.",
      "Khoảng đọc điểm: từ 85 là tốt, từ 65 đến dưới 85 là cần cải thiện, dưới 65 là yếu.",
      "Tốc độ đo bằng Google PageSpeed Insights. Ngưỡng theo Google: LCP tốt khi không quá 2,5 giây, INP không quá 200 mili giây, CLS không quá 0,1.",
      "Công cụ đọc mã HTML do máy chủ trả về, không chạy JavaScript. Công cụ thử một số liên kết nội bộ của trang, không dò toàn bộ website.",
    ],
    checks: {
      http_4xx: { name: "Trang trả về lỗi 4xx", why: "Trang báo không tồn tại hoặc không cho truy cập thì công cụ tìm kiếm không lập chỉ mục.", fix: "Kiểm tra lại địa chỉ. Nếu trang đã đổi địa chỉ, đặt chuyển hướng 301 về trang mới." },
      http_5xx: { name: "Máy chủ trả về lỗi 5xx", why: "Máy chủ lỗi thì khách và công cụ tìm kiếm đều không đọc được trang.", fix: "Xem nhật ký lỗi của máy chủ hoặc liên hệ đơn vị hosting." },
      blocked_by_robots: { name: "Trang bị robots.txt chặn", why: "Công cụ tìm kiếm không đọc nội dung của trang bị chặn.", fix: "Gỡ dòng Disallow áp dụng cho trang này trong robots.txt nếu doanh nghiệp muốn trang xuất hiện trên kết quả tìm kiếm." },
      robots_blocks_all: { name: "robots.txt chặn toàn bộ website", why: "Dòng “Disallow: /” yêu cầu mọi công cụ tìm kiếm không đọc website.", fix: "Sửa robots.txt để chỉ chặn những khu vực thật sự cần ẩn." },
      noindex_page: { name: "Trang yêu cầu không lập chỉ mục", why: "Thẻ noindex khiến trang không xuất hiện trên kết quả tìm kiếm.", fix: "Gỡ noindex khỏi thẻ meta robots hoặc header X-Robots-Tag nếu đây là trang cần được tìm thấy." },
      canonical_other: { name: "Canonical trỏ sang trang khác", why: "Trang đang báo với công cụ tìm kiếm rằng bản chính nằm ở địa chỉ khác, nên trang này có thể không được lập chỉ mục.", fix: "Đặt canonical về chính trang, trừ khi doanh nghiệp chủ ý gộp nội dung về địa chỉ kia." },
      canonical_multiple: { name: "Có nhiều thẻ canonical", why: "Nhiều thẻ canonical mâu thuẫn khiến công cụ tìm kiếm bỏ qua tất cả.", fix: "Chỉ giữ một thẻ canonical trong phần head." },
      canonical_missing: { name: "Thiếu thẻ canonical", why: "Khi một nội dung mở được bằng nhiều địa chỉ, canonical cho biết địa chỉ nào là bản chính.", fix: "Thêm thẻ link rel=\"canonical\" trỏ về địa chỉ chính của trang." },
      redirect_chain: { name: "Chuyển hướng nhiều bước", why: "Mỗi bước chuyển hướng làm trang tải chậm hơn và có thể khiến công cụ tìm kiếm dừng giữa chừng.", fix: "Chuyển hướng thẳng từ địa chỉ cũ tới địa chỉ cuối." },
      robots_missing: { name: "Không có tệp robots.txt", why: "robots.txt cho công cụ tìm kiếm biết khu vực nào được đọc và sitemap nằm ở đâu.", fix: "Tạo robots.txt ở thư mục gốc của website và khai báo địa chỉ sitemap." },
      sitemap_missing: { name: "Không tìm thấy sitemap", why: "Sitemap giúp công cụ tìm kiếm phát hiện đủ các trang của website.", fix: "Tạo sitemap.xml và khai báo trong robots.txt hoặc Google Search Console." },
      redirect_302: { name: "Dùng chuyển hướng tạm thời", why: "Chuyển hướng 302 hoặc 307 báo rằng địa chỉ cũ sẽ quay lại, nên công cụ tìm kiếm có thể giữ địa chỉ cũ.", fix: "Nếu trang đã đổi địa chỉ hẳn, dùng chuyển hướng 301 hoặc 308." },
      sitemap_not_in_robots: { name: "robots.txt chưa khai báo sitemap", why: "Khai báo sitemap trong robots.txt giúp mọi công cụ tìm kiếm tìm thấy sitemap.", fix: "Thêm dòng “Sitemap:” kèm địa chỉ đầy đủ của sitemap vào robots.txt." },
      ai_bots_blocked: { name: "Đang chặn trình thu thập của công cụ AI", why: "Nội dung bị chặn sẽ không được các trợ lý AI đọc và dẫn nguồn.", fix: "Đây là lựa chọn của doanh nghiệp. Gỡ chặn trong robots.txt nếu muốn nội dung xuất hiện trong câu trả lời của AI." },
      title_missing: { name: "Thiếu thẻ tiêu đề", why: "Thẻ title là dòng tiêu đề hiển thị trên kết quả tìm kiếm.", fix: "Viết tiêu đề nêu rõ nội dung trang và tên thương hiệu." },
      h1_missing: { name: "Thiếu tiêu đề H1", why: "H1 cho người đọc và công cụ tìm kiếm biết chủ đề chính của trang.", fix: "Đặt một thẻ H1 nêu chủ đề chính của trang." },
      title_too_long: { name: "Tiêu đề quá dài", why: "Tiêu đề dài bị cắt trên kết quả tìm kiếm.", fix: "Rút gọn tiêu đề và đưa ý quan trọng lên đầu." },
      title_too_short: { name: "Tiêu đề quá ngắn", why: "Tiêu đề quá ngắn không đủ để mô tả nội dung trang.", fix: "Bổ sung nội dung chính của trang và tên thương hiệu vào tiêu đề." },
      meta_desc_missing: { name: "Thiếu mô tả trang", why: "Không có thẻ meta description thì công cụ tìm kiếm tự chọn một đoạn bất kỳ để hiển thị.", fix: "Viết một đến hai câu nêu nội dung trang và lý do nên bấm vào." },
      h1_multiple: { name: "Có nhiều thẻ H1", why: "Nhiều H1 làm chủ đề chính của trang không rõ ràng.", fix: "Giữ một H1 và chuyển các tiêu đề còn lại thành H2." },
      img_alt_missing: { name: "Ảnh thiếu mô tả thay thế", why: "Thuộc tính alt giúp công cụ tìm kiếm và người dùng trình đọc màn hình hiểu nội dung ảnh.", fix: "Thêm mô tả ngắn cho từng ảnh có nội dung. Ảnh trang trí để alt rỗng." },
      thin_content: { name: "Nội dung trên trang quá ít", why: "Trang có ít chữ khó trả lời đủ câu hỏi của người tìm kiếm.", fix: "Bổ sung thông tin khách hàng cần: sản phẩm, quy trình, câu hỏi thường gặp." },
      lang_missing: { name: "Chưa khai báo ngôn ngữ", why: "Thuộc tính lang giúp trình duyệt và công cụ tìm kiếm xử lý đúng ngôn ngữ của trang.", fix: "Thêm thuộc tính lang vào thẻ html, ví dụ lang=\"vi\"." },
      meta_desc_too_long: { name: "Mô tả trang quá dài", why: "Mô tả dài bị cắt trên kết quả tìm kiếm.", fix: "Rút gọn mô tả và đặt ý chính ở câu đầu." },
      heading_skip: { name: "Thứ tự tiêu đề bị nhảy cấp", why: "Tiêu đề nhảy cấp, ví dụ từ H2 xuống H4, làm cấu trúc trang khó hiểu với trình đọc màn hình.", fix: "Sắp xếp tiêu đề theo thứ tự H1, H2, H3." },
      og_missing: { name: "Thiếu thẻ Open Graph", why: "Khi chia sẻ lên mạng xã hội hoặc ứng dụng nhắn tin, liên kết sẽ không có tiêu đề và ảnh xem trước như mong muốn.", fix: "Thêm thẻ og:title và og:image vào phần head." },
      schema_missing: { name: "Chưa có dữ liệu có cấu trúc", why: "Dữ liệu có cấu trúc (schema.org) giúp công cụ tìm kiếm hiểu loại nội dung của trang.", fix: "Thêm JSON-LD phù hợp với loại trang, ví dụ Organization, Product hoặc Article." },
      broken_internal_link: { name: "Có liên kết nội bộ hỏng", why: "Khách bấm vào sẽ gặp trang lỗi, và công cụ tìm kiếm không đi tiếp được qua liên kết đó.", fix: "Sửa địa chỉ liên kết hoặc gỡ liên kết." },
      link_to_redirect: { name: "Liên kết nội bộ trỏ tới địa chỉ chuyển hướng", why: "Mỗi lần chuyển hướng làm trang đích tải chậm hơn.", fix: "Sửa liên kết trỏ thẳng tới địa chỉ cuối." },
      generic_anchor: { name: "Chữ liên kết chưa rõ nghĩa", why: "Chữ liên kết như “xem thêm” hoặc “tại đây” không cho biết trang đích nói về điều gì.", fix: "Đổi chữ liên kết thành mô tả ngắn về trang đích." },
      schema_invalid: { name: "Dữ liệu có cấu trúc bị lỗi", why: "JSON-LD sai cú pháp bị công cụ tìm kiếm bỏ qua.", fix: "Sửa lỗi cú pháp và kiểm tra lại bằng công cụ Rich Results Test của Google." },
      hreflang_invalid: { name: "Thẻ hreflang chưa đúng", why: "Hreflang sai có thể khiến công cụ tìm kiếm hiển thị nhầm phiên bản ngôn ngữ.", fix: "Dùng mã ngôn ngữ hợp lệ và thêm thẻ trỏ về chính trang." },
      internal_nofollow: { name: "Liên kết nội bộ gắn nofollow", why: "Nofollow trên liên kết nội bộ cản công cụ tìm kiếm đi tiếp trong website.", fix: "Gỡ rel=\"nofollow\" khỏi liên kết tới các trang của chính website." },
      breadcrumb_missing: { name: "Chưa có đường dẫn điều hướng", why: "Breadcrumb giúp khách và công cụ tìm kiếm hiểu vị trí của trang trong website.", fix: "Thêm breadcrumb cho các trang nằm sâu, kèm dữ liệu BreadcrumbList nếu có thể." },
      url_unfriendly: { name: "Địa chỉ trang khó đọc", why: "Địa chỉ dài, có ký tự lạ hoặc nhiều tham số khó đọc và khó chia sẻ.", fix: "Dùng địa chỉ ngắn, chữ thường, các từ nối bằng dấu gạch ngang. Đổi địa chỉ thì nhớ đặt chuyển hướng 301." },
      https_missing: { name: "Trang không dùng HTTPS", why: "Trình duyệt cảnh báo “Không bảo mật” với trang HTTP.", fix: "Cài chứng chỉ SSL và chuyển toàn bộ website sang HTTPS." },
      http_not_redirected: { name: "Bản HTTP không chuyển sang HTTPS", why: "Khách vào bằng địa chỉ http:// vẫn ở lại bản không bảo mật.", fix: "Đặt chuyển hướng 301 từ HTTP sang HTTPS cho toàn bộ website." },
      viewport_missing: { name: "Thiếu thẻ viewport", why: "Không có thẻ viewport thì trang hiển thị thu nhỏ trên điện thoại.", fix: "Thêm thẻ meta viewport với width=device-width, initial-scale=1." },
      mixed_content: { name: "Trang HTTPS tải tài nguyên qua HTTP", why: "Trình duyệt chặn hoặc cảnh báo các tài nguyên không bảo mật.", fix: "Đổi địa chỉ ảnh, script và stylesheet sang HTTPS." },
      slow_response: { name: "Máy chủ phản hồi chậm", why: "Máy chủ phản hồi chậm làm cả trang tải chậm.", fix: "Kiểm tra hosting, bộ nhớ đệm và các truy vấn cơ sở dữ liệu." },
      page_heavy: { name: "Mã HTML của trang nặng", why: "Tệp HTML lớn tải chậm trên mạng di động.", fix: "Giảm mã nhúng trực tiếp trong HTML và chia nhỏ nội dung dài." },
      home_noindex: { name: "Trang chủ yêu cầu không lập chỉ mục", why: "Trang chủ gắn noindex thì không xuất hiện trên kết quả tìm kiếm.", fix: "Gỡ noindex khỏi thẻ meta robots hoặc header X-Robots-Tag của trang chủ." },
      cwv_lcp: { name: "Nội dung chính hiện ra chậm (LCP)", why: "LCP đo thời gian phần nội dung lớn nhất của trang hiện ra. Google xem trên 2,5 giây là chưa tốt.", fix: "Nén và thu nhỏ ảnh đầu trang, tải trước ảnh chính và phông chữ, bớt JavaScript chặn hiển thị." },
      cwv_cls: { name: "Bố cục nhảy khi tải (CLS)", why: "Các khối dịch chuyển trong lúc tải làm khách bấm nhầm. Google xem CLS trên 0,1 là chưa tốt.", fix: "Đặt sẵn kích thước cho ảnh, video và khung nhúng; không chèn nội dung lên trên phần đã hiện." },
      cwv_inp: { name: "Phản hồi chậm khi bấm (INP)", why: "INP đo độ trễ từ lúc khách bấm tới lúc trang phản hồi. Google xem trên 200 mili giây là chưa tốt.", fix: "Giảm và chia nhỏ JavaScript chạy trên trang, nhất là mã của bên thứ ba." },
      perf_score_low: { name: "Điểm hiệu suất trên điện thoại dưới 50", why: "Điểm Lighthouse dưới 50 nghĩa là trang tải chậm trên điện thoại.", fix: "Làm theo các gợi ý trong báo cáo PageSpeed Insights về ảnh, JavaScript, phông chữ và bộ nhớ đệm." },
      stale_content: { name: "Bài viết lâu chưa cập nhật", why: "Bài viết hơn 18 tháng chưa sửa dễ chứa thông tin đã cũ.", fix: "Rà lại nội dung, cập nhật thông tin và ngày sửa đổi." },
      author_missing: { name: "Bài viết chưa ghi tác giả", why: "Thông tin tác giả giúp người đọc và công cụ tìm kiếm đánh giá độ tin cậy của bài.", fix: "Ghi tên tác giả kèm vài dòng giới thiệu." },
      about_contact_missing: { name: "Chưa thấy liên kết tới trang Giới thiệu hoặc Liên hệ", why: "Khách và công cụ tìm kiếm dựa vào hai trang này để biết ai đứng sau website.", fix: "Đặt liên kết tới trang Giới thiệu và trang Liên hệ ở menu hoặc chân trang." },
      analytics_missing: { name: "Trang chưa gắn mã đo lường GA4 hoặc GTM", why: "Không có mã đo lường thì doanh nghiệp không biết khách đến từ đâu và làm gì trên trang.", fix: "Gắn Google Analytics 4 hoặc Google Tag Manager lên mọi trang." },
      service_no_cta: { name: "Trang chưa có form hoặc nút liên hệ", why: "Khách quan tâm nhưng không thấy cách liên hệ ngay trên trang thì dễ rời đi.", fix: "Thêm form ngắn hoặc nút gọi, nhắn tin, đặt lịch ở chỗ dễ thấy." },
    },
  },
  en: {
    form: {
      label: "Address of the page to check",
      placeholder: "yourcompany.com/products",
      hint: "Public pages only. Aegis opens the page once from its own server to read it. It does not sign in and changes nothing on your website.",
      submit: "Check my website",
      checking: "Checking…",
      checkingNote: "This can take up to a minute, because the tool also measures page speed.",
    },
    errors: {
      INVALID_URL: "That address does not look right. Enter the address of a public page, for example yourcompany.com.",
      FORBIDDEN_TARGET: "The tool cannot check this address. Only public pages on the Internet are accepted.",
      RATE_LIMITED: "You have run several checks in a short time. Please try again in a few minutes.",
      NOT_CONFIGURED: "The checker is paused for now. Please come back later.",
      BUSY: "The checker is handling many requests. Please try again in a few minutes.",
      UPSTREAM: "The page could not be checked. Please try again later.",
      BAD_REQUEST: "Invalid request. Please reload the page and try again.",
      NETWORK: "Could not reach the server. Please check your connection and try again.",
    },
    retry: "Try again",
    result: {
      page: "Page checked",
      checkedAt: "Checked at {d}",
      redirected: "The address you entered redirects to",
      partial: "Partial result: some checks could not be measured this time.",
      unreadable: "The tool could not read this page, so there is no score.",
      reasons: {
        blocked_by_robots: "The website's robots.txt does not allow the tool to read this page.",
        http_error: "The website's server returned an error code.",
        timeout: "The website took too long to respond.",
        not_html: "This address is not an HTML page.",
        too_large: "The page is too large to read within the tool's limits.",
        dns: "This domain name could not be found.",
        connect: "Could not connect to the website.",
        too_many_redirects: "The page redirects too many times.",
        js_shell: "The page content is built by JavaScript in the browser, so the content checks could not be measured.",
        time_budget: "Time ran out before every check could finish.",
      },
      reasonFallback: "The cause could not be determined.",
      groupsTitle: "Score by area",
      measured: "{m} of {t} checks measured",
      notMeasured: "Not measured",
      topTitle: "What to fix first",
      restTitle: "Other findings",
      passed: "{n} checks passed.",
      clean: "The page passed every check that was measured.",
      cleanNext: "Check again after any major change to the page's content or structure.",
      why: "Why it matters",
      fix: "How to fix it",
      selfFix: "You can fix this yourself",
      needsDev: "Needs a technical person",
      evidence: "Evidence",
      links: "{s} of {t} internal links on the page were tested.",
      unmeasuredTitle: "Not measured this time",
      scope: "The result applies to one page at the time of the check. The score does not describe your whole website and does not predict Google rankings.",
      overviewTitle: "Overview",
      bands: { good: "Good", warn: "Needs work", bad: "Weak" },
      counts: "{e} errors · {w} to fix · {n} notes",
      groupLocked: "Needs a full-site crawl",
      scoredBy: { tool: "Scored by the Aegis SEO tool, with the same formula as its full audit.", local: "Scored with the same formula as the Aegis SEO tool." },
      checklistTitle: "Every check in detail",
      checklistLead: "Every check run on this page, by area. Open any item that did not pass to see why and how to fix it.",
      status: { pass: "Passed", fail: "Not passed", unmeasured: "Not measured" },
      speed: {
        title: "Page speed",
        lead: "Measured with Google PageSpeed Insights. The overall score uses the mobile measurement only.",
        mobile: "Mobile",
        desktop: "Desktop",
        perf: "Performance score",
        lcp: "Main content shown (LCP)",
        inp: "Response to taps (INP)",
        cls: "Layout stability (CLS)",
        rating: { good: "Good", needs: "Needs work", poor: "Poor" },
        field: "Measured from real Chrome users",
        lab: "Measured in a test environment",
        none: "No measurement",
        seconds: "{s} s",
        ms: "{ms} ms",
      },
    },
    deep: {
      title: "In-depth analysis",
      lead: "The free check reads one page. The parts below need a crawl of the whole website or access to your own data, so Aegis covers them in a consultation.",
      cta: "Get this analysis",
      covers: "Covers",
      items: {
        site: {
          title: "Full website crawl",
          body: "Issues that only show when pages are compared with each other.",
          covers: ["Titles, descriptions and content duplicated across pages", "Pages with no links pointing to them, pages buried too deep", "Broken links on every page, outbound links included", "Sitemap pages that are blocked, broken or set to noindex"],
        },
        authority: {
          title: "Authority and backlinks",
          body: "How other websites mention and link to yours.",
          covers: ["Number of domains linking to your website", "Placed links that were removed or switched to nofollow", "Author information on articles"],
        },
        keywords: {
          title: "Keywords and landing pages",
          body: "What customers search for, and whether your website already answers it.",
          covers: ["Keyword groups by industry and by product", "Keyword clusters with no matching landing page"],
        },
        measurement: {
          title: "Search Console and GA4",
          body: "Real Google data about your website, with view access you grant.",
          covers: ["Whether key pages are indexed by Google", "Whether GA4 records conversion events", "Whether the tracking code is on every page"],
        },
      },
      bookingTitle: "Book this analysis: {t}",
    },
    levels: { blocker: "Blocking issue", error: "Error", warning: "Should fix", note: "Note" },
    groups: { crawl: "Crawling and indexing", onpage: "On-page", performance: "Performance and experience", content: "Content", structure: "Structure and internal links", authority: "Authority", measurement: "Measurement and conversion" },
    evidence: {
      status: "Status code",
      error: "Error",
      chain: "Redirect chain",
      final: "Final address",
      robots: "Robots tag",
      canonical: "Canonical",
      canonicals: "Canonical tags",
      title: "Title",
      length: "Characters",
      h1: "H1",
      at: "Location",
      count: "Count",
      total: "Total",
      examples: "Examples",
      reasons: "Reasons",
      blocks: "Data blocks",
      invalid: "Invalid values",
      selfReference: "Self-referencing tag is missing",
      ogTitle: "og:title is missing",
      ogImage: "og:image is missing",
      ms: "Response time (ms)",
      kb: "Size (KB)",
      words: "Words",
      min: "Minimum",
      broken: "Broken links",
      links: "Links",
      sampled: "Links tested",
      tried: "Tried",
      blocked: "Blocked",
      agent: "Crawler",
      lcp_ms: "LCP (ms)",
      cls: "CLS",
      inp_ms: "INP (ms)",
      score: "Performance score",
      other_tools: "Other tracking tools found",
      months: "Months since last update",
      date: "Date",
      about: "No link to an About page found",
      contact: "No link to a Contact page found",
      reason: "Reason",
    },
    criteria: [
      "Scored by the Aegis SEO tool, with the same formula as its full audit, on the checks that can run on a single page.",
      "Seven areas, 100 in total: crawling and indexing 20, on-page 20, performance 15, content 15, structure 10, authority 10, measurement 10.",
      "Each check has a level: errors weigh 3, items to fix weigh 2, notes are shown but not scored. Area score = 100 × (1 − weighted share of checks with issues).",
      "Blocking issues (page blocked by robots.txt, homepage set to noindex, website without HTTPS) cap that area at 40 and the overall score at 60.",
      "Areas that could not be measured are left out. The overall score is shown only when at least 70% of the weight was measured. A page that cannot be read gets no score.",
      "Reading the score: 85 and above is good, 65 to under 85 needs work, under 65 is weak.",
      "Speed is measured with Google PageSpeed Insights. Google's thresholds: LCP is good at 2.5 seconds or less, INP at 200 ms or less, CLS at 0.1 or less.",
      "The tool reads the HTML returned by the server and does not run JavaScript. It tests a sample of the page's internal links and does not crawl the whole website.",
    ],
    checks: {
      http_4xx: { name: "The page returns a 4xx error", why: "A page that reports it is missing or forbidden is not indexed by search engines.", fix: "Check the address. If the page has moved, add a 301 redirect to the new one." },
      http_5xx: { name: "The server returns a 5xx error", why: "When the server fails, neither customers nor search engines can read the page.", fix: "Review the server error log or contact your hosting provider." },
      blocked_by_robots: { name: "The page is blocked by robots.txt", why: "Search engines do not read the content of a blocked page.", fix: "Remove the Disallow rule that covers this page if you want it to appear in search results." },
      robots_blocks_all: { name: "robots.txt blocks the whole website", why: "“Disallow: /” asks every search engine not to read the website.", fix: "Edit robots.txt so it only blocks the areas that really need to stay hidden." },
      noindex_page: { name: "The page asks not to be indexed", why: "A noindex tag keeps the page out of search results.", fix: "Remove noindex from the meta robots tag or the X-Robots-Tag header if this page should be found." },
      canonical_other: { name: "The canonical points to another page", why: "The page tells search engines that the main version lives elsewhere, so this page may not be indexed.", fix: "Point the canonical at the page itself, unless you mean to consolidate into the other address." },
      canonical_multiple: { name: "More than one canonical tag", why: "Conflicting canonical tags are ignored by search engines.", fix: "Keep a single canonical tag in the head." },
      canonical_missing: { name: "No canonical tag", why: "When the same content opens at several addresses, the canonical says which one is the main version.", fix: "Add a link rel=\"canonical\" tag pointing at the page's main address." },
      redirect_chain: { name: "Multi-step redirect", why: "Every redirect step slows the page down and search engines may stop partway.", fix: "Redirect straight from the old address to the final one." },
      robots_missing: { name: "No robots.txt file", why: "robots.txt tells search engines which areas they may read and where the sitemap is.", fix: "Create robots.txt at the root of the website and declare the sitemap address." },
      sitemap_missing: { name: "No sitemap found", why: "A sitemap helps search engines discover all the pages of a website.", fix: "Create sitemap.xml and declare it in robots.txt or Google Search Console." },
      redirect_302: { name: "Temporary redirect in use", why: "A 302 or 307 redirect says the old address will return, so search engines may keep the old one.", fix: "If the page has moved for good, use a 301 or 308 redirect." },
      sitemap_not_in_robots: { name: "robots.txt does not declare the sitemap", why: "Declaring the sitemap in robots.txt helps every search engine find it.", fix: "Add a “Sitemap:” line with the full sitemap address to robots.txt." },
      ai_bots_blocked: { name: "AI crawlers are blocked", why: "Blocked content is not read or cited by AI assistants.", fix: "This is your choice. Remove the block in robots.txt if you want your content to appear in AI answers." },
      title_missing: { name: "No title tag", why: "The title tag is the headline shown in search results.", fix: "Write a title that states what the page is about and your brand name." },
      h1_missing: { name: "No H1 heading", why: "The H1 tells readers and search engines the main topic of the page.", fix: "Add one H1 that states the main topic." },
      title_too_long: { name: "The title is too long", why: "Long titles are cut off in search results.", fix: "Shorten the title and put the key point first." },
      title_too_short: { name: "The title is too short", why: "A very short title cannot describe the page.", fix: "Add the page's main topic and your brand name to the title." },
      meta_desc_missing: { name: "No page description", why: "Without a meta description, search engines pick an arbitrary snippet to show.", fix: "Write one or two sentences on what the page offers and why to click." },
      h1_multiple: { name: "More than one H1", why: "Several H1 headings make the main topic unclear.", fix: "Keep one H1 and turn the others into H2 headings." },
      img_alt_missing: { name: "Images without alt text", why: "Alt text helps search engines and screen reader users understand an image.", fix: "Add a short description to each meaningful image. Leave alt empty for decorative ones." },
      thin_content: { name: "Very little content on the page", why: "A page with little text struggles to answer what searchers ask.", fix: "Add what customers need to know: products, process, frequently asked questions." },
      lang_missing: { name: "Language not declared", why: "The lang attribute helps browsers and search engines handle the page's language correctly.", fix: "Add a lang attribute to the html tag, for example lang=\"en\"." },
      meta_desc_too_long: { name: "The page description is too long", why: "Long descriptions are cut off in search results.", fix: "Shorten the description and lead with the key point." },
      heading_skip: { name: "Heading levels are skipped", why: "Skipped levels, such as H2 to H4, make the page structure harder to follow for screen readers.", fix: "Order headings as H1, H2, H3." },
      og_missing: { name: "Open Graph tags are missing", why: "When shared on social media or messaging apps, the link will not show the title and preview image you want.", fix: "Add og:title and og:image tags to the head." },
      schema_missing: { name: "No structured data", why: "Structured data (schema.org) helps search engines understand what kind of content the page holds.", fix: "Add JSON-LD that fits the page type, such as Organization, Product or Article." },
      broken_internal_link: { name: "Broken internal links", why: "Customers who click land on an error page, and search engines cannot follow the link.", fix: "Fix the link address or remove the link." },
      link_to_redirect: { name: "Internal links point to redirects", why: "Each redirect makes the target page load more slowly.", fix: "Point the link straight at the final address." },
      generic_anchor: { name: "Link text is not descriptive", why: "Link text such as “read more” or “here” does not say what the target page is about.", fix: "Replace the link text with a short description of the target page." },
      schema_invalid: { name: "Structured data has errors", why: "JSON-LD with syntax errors is ignored by search engines.", fix: "Fix the syntax and test again with Google's Rich Results Test." },
      hreflang_invalid: { name: "hreflang tags are not correct", why: "Wrong hreflang can make search engines show the wrong language version.", fix: "Use valid language codes and add a tag that points at the page itself." },
      internal_nofollow: { name: "Internal links carry nofollow", why: "Nofollow on internal links stops search engines from moving through the website.", fix: "Remove rel=\"nofollow\" from links to your own pages." },
      breadcrumb_missing: { name: "No breadcrumb trail", why: "Breadcrumbs help customers and search engines see where a page sits in the website.", fix: "Add breadcrumbs to deep pages, with BreadcrumbList data if possible." },
      url_unfriendly: { name: "The page address is hard to read", why: "Long addresses with odd characters or many parameters are hard to read and share.", fix: "Use short, lowercase addresses with hyphens between words. Add a 301 redirect when you change an address." },
      https_missing: { name: "The page does not use HTTPS", why: "Browsers warn “Not secure” on HTTP pages.", fix: "Install an SSL certificate and move the whole website to HTTPS." },
      http_not_redirected: { name: "HTTP does not redirect to HTTPS", why: "Visitors who arrive at the http:// address stay on the insecure version.", fix: "Add a 301 redirect from HTTP to HTTPS for the whole website." },
      viewport_missing: { name: "No viewport tag", why: "Without a viewport tag the page appears zoomed out on phones.", fix: "Add a meta viewport tag with width=device-width, initial-scale=1." },
      mixed_content: { name: "HTTPS page loads resources over HTTP", why: "Browsers block or warn about insecure resources.", fix: "Change image, script and stylesheet addresses to HTTPS." },
      slow_response: { name: "The server responds slowly", why: "A slow server response slows the whole page.", fix: "Review hosting, caching and database queries." },
      page_heavy: { name: "The page's HTML is heavy", why: "Large HTML files load slowly on mobile networks.", fix: "Reduce code inlined in the HTML and split long content." },
      home_noindex: { name: "The homepage asks not to be indexed", why: "A homepage set to noindex does not appear in search results.", fix: "Remove noindex from the homepage's meta robots tag or X-Robots-Tag header." },
      cwv_lcp: { name: "Main content shows slowly (LCP)", why: "LCP measures when the largest content on the page appears. Google treats over 2.5 seconds as not good.", fix: "Compress and resize the top image, preload the main image and fonts, and cut render-blocking JavaScript." },
      cwv_cls: { name: "Layout shifts while loading (CLS)", why: "Blocks that move while the page loads make customers tap the wrong thing. Google treats CLS over 0.1 as not good.", fix: "Reserve space for images, videos and embeds, and do not insert content above what is already shown." },
      cwv_inp: { name: "Slow response to taps (INP)", why: "INP measures the delay between a tap and the page responding. Google treats over 200 ms as not good.", fix: "Reduce and split the JavaScript running on the page, third-party code in particular." },
      perf_score_low: { name: "Mobile performance score below 50", why: "A Lighthouse score below 50 means the page loads slowly on phones.", fix: "Follow the PageSpeed Insights suggestions on images, JavaScript, fonts and caching." },
      stale_content: { name: "Article not updated for a long time", why: "Articles untouched for more than 18 months often carry outdated information.", fix: "Review the content, update the facts and the modified date." },
      author_missing: { name: "Article has no author", why: "Author information helps readers and search engines judge how far to trust an article.", fix: "Name the author with a short bio." },
      about_contact_missing: { name: "No link to an About or Contact page", why: "Customers and search engines rely on these pages to see who runs the website.", fix: "Link to your About and Contact pages from the menu or footer." },
      analytics_missing: { name: "No GA4 or GTM tracking code", why: "Without tracking you cannot see where visitors come from or what they do.", fix: "Install Google Analytics 4 or Google Tag Manager on every page." },
      service_no_cta: { name: "No form or contact button on the page", why: "Interested visitors who see no way to get in touch tend to leave.", fix: "Add a short form or a call, message or booking button where it is easy to see." },
    },
  },
};
