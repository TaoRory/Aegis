import type { CostBlocker, CostGap, CostScopeId } from "@/lib/tools/team-cost";

import type { SiteLang } from "../routes";

/**
 * Chữ của bảng tính "Chi phí đội Marketing" (đề xuất phễu 2026-12-12, mục B9).
 * ⚑ NHÁP: do Claude soạn từ đề xuất, chờ chủ dự án chỉnh. Cách tính nằm ở src/lib/tools/team-cost.ts.
 * Không ghi mức lương, mức giá hay ví dụ bằng tiền nào: mọi con số do khách nhập. Không nhắc sản phẩm chưa mở trên website.
 * Kết quả chỉ nêu bên nào thấp hơn, không khuyên chọn bên nào (làm nội bộ có lợi hơn thì công cụ vẫn nói đúng như vậy).
 */
export type CostCopy = {
  parts: { scope: string; inhouse: string; outsource: string };
  /** Nhắc nhập mọi khoản theo cùng một đơn vị tiền */
  unit: string;
  scope: {
    lead: string;
    qty: string;
    inhouse: string;
    outsource: string;
    items: Record<CostScopeId, string>;
    adNote: string;
  };
  inhouse: {
    lead: string;
    /** {n} = số thứ tự vai trò */
    role: string;
    name: string;
    nameHint: string;
    monthly: string;
    share: string;
    shareHint: string;
    add: string;
    remove: string;
    tools: string;
    management: string;
    hiring: string;
  };
  outsource: { lead: string; fee: string; internal: string; internalHint: string; extra: string; tools: string };
  submit: string;
  empty: string;
  result: {
    inhouseTitle: string;
    outsourceTitle: string;
    lines: { staff: string; tools: string; management: string; hiring: string; fee: string; internal: string; extra: string };
    unitNote: string;
    diffTitle: string;
    /** {n} = số tiền chênh lệch đã định dạng */
    lower: { inhouse: string; outsource: string; equal: string };
    diffNote: string;
    blockedTitle: string;
    blockedLead: string;
    blockers: Record<CostBlocker, string>;
    onlyInhouse: string;
    onlyOutsource: string;
    neither: string;
    gapsTitle: string;
    gapsLead: string;
    gaps: Record<CostGap, string>;
    scopeTitle: string;
    covered: { both: string; inhouse: string; outsource: string; neither: string };
    edit: string;
  };
  /** Tên mục gập giải thích cách làm (công cụ này không chấm điểm) */
  criteriaTitle: string;
  criteria: string[];
  /** Nút và form "Nhận báo giá theo khối lượng này" (đi qua cổng lead chung) */
  quote: { action: string; title: string; lead: string; send: string; doneTitle: string; doneBody: string };
};

export const costCopy: Record<SiteLang, CostCopy> = {
  vi: {
    parts: { scope: "Khối lượng công việc mỗi tháng", inhouse: "Chi phí khi dùng đội nội bộ", outsource: "Chi phí khi thuê ngoài" },
    unit: "Nhập mọi khoản theo cùng một đơn vị tiền.",
    scope: {
      lead: "Nhập khối lượng doanh nghiệp cần mỗi tháng, bỏ trống dòng không cần. Hai phương án chỉ so được khi cùng đảm nhận một khối lượng: phương án nào không làm đầu việc đó thì bỏ dấu chọn.",
      qty: "Số lượng",
      inhouse: "Đội nội bộ làm",
      outsource: "Gói thuê ngoài gồm",
      items: {
        articles: "Bài viết",
        videos: "Video",
        landing: "Trang đích",
        campaigns: "Chiến dịch",
        meetings: "Buổi họp",
        revisions: "Số vòng sửa cho mỗi sản phẩm",
        response: "Thời gian phản hồi mong muốn (giờ)",
        onsite: "Số buổi cần có mặt tại doanh nghiệp",
      },
      adNote: "Ngân sách quảng cáo không tính vào bên nào, vì khoản này doanh nghiệp chi như nhau ở cả hai phương án.",
    },
    inhouse: {
      lead: "Nhập từng vai trò tham gia khối lượng trên. Mỗi vai trò cần chi phí mỗi tháng và phần thời gian dành cho khối lượng này.",
      role: "Vai trò {n}",
      name: "Tên vai trò",
      nameHint: "Ví dụ: người viết nội dung",
      monthly: "Chi phí mỗi tháng",
      share: "Phần thời gian cho khối lượng này (%)",
      shareHint: "Doanh nghiệp tự ước tính. Người làm toàn thời gian cho khối lượng này thì nhập 100.",
      add: "Thêm vai trò",
      remove: "Bỏ vai trò này",
      tools: "Công cụ và phần mềm mỗi tháng (không bắt buộc)",
      management: "Thời gian quản lý quy ra chi phí mỗi tháng (không bắt buộc)",
      hiring: "Chi phí tuyển dụng phân bổ theo tháng (không bắt buộc)",
    },
    outsource: {
      lead: "Nhập theo báo giá doanh nghiệp đang cân nhắc. Công cụ không có sẵn mức giá nào.",
      fee: "Phí gói mỗi tháng",
      internal: "Phần việc doanh nghiệp vẫn tự làm, quy ra chi phí mỗi tháng (không bắt buộc)",
      internalHint: "Ví dụ: thời gian của người điều phối và duyệt nội dung.",
      extra: "Sản xuất ngoài gói mỗi tháng (không bắt buộc)",
      tools: "Công cụ và phần mềm mỗi tháng (không bắt buộc)",
    },
    submit: "So sánh chi phí",
    empty: "Vui lòng nhập ít nhất một khoản chi phí để so sánh.",
    result: {
      inhouseTitle: "Đội nội bộ, mỗi tháng",
      outsourceTitle: "Thuê ngoài, mỗi tháng",
      lines: {
        staff: "Nhân sự theo phần thời gian",
        tools: "Công cụ và phần mềm",
        management: "Quản lý",
        hiring: "Tuyển dụng phân bổ",
        fee: "Phí gói",
        internal: "Phần doanh nghiệp tự làm",
        extra: "Sản xuất ngoài gói",
      },
      unitNote: "Số tiền theo đơn vị doanh nghiệp đã nhập.",
      diffTitle: "Chênh lệch",
      lower: {
        inhouse: "Trên cùng khối lượng, đội nội bộ thấp hơn {n} mỗi tháng.",
        outsource: "Trên cùng khối lượng, thuê ngoài thấp hơn {n} mỗi tháng.",
        equal: "Trên cùng khối lượng, hai phương án có chi phí bằng nhau.",
      },
      diffNote: "Con số này chỉ so chi phí. Chất lượng, tốc độ và rủi ro khi thay người không nằm trong phép tính.",
      blockedTitle: "Chưa so được hai phương án",
      blockedLead: "Công cụ không nêu con số chênh lệch cho tới khi các điểm dưới đây được làm rõ.",
      blockers: {
        no_scope: "Chưa nhập khối lượng công việc, nên chưa biết hai phương án có làm cùng một lượng việc hay không.",
        scope_mismatch: "Có đầu việc chỉ một phương án đảm nhận. Doanh nghiệp cần kiểm tra chênh lệch phạm vi trước khi so chi phí.",
        no_roles: "Chưa nhập vai trò nào của đội nội bộ.",
        role_share: "Có vai trò chưa nhập phần thời gian dành cho khối lượng này.",
        no_fee: "Chưa nhập phí gói thuê ngoài.",
      },
      onlyInhouse: "Chỉ đội nội bộ đảm nhận",
      onlyOutsource: "Chỉ thuê ngoài đảm nhận",
      neither: "Chưa phương án nào đảm nhận",
      gapsTitle: "Giả định còn thiếu",
      gapsLead: "Các khoản dưới đây đang để trống và được tính là 0. Tổng thực tế có thể cao hơn.",
      gaps: {
        inhouse_tools: "Công cụ và phần mềm của đội nội bộ",
        inhouse_management: "Thời gian quản lý đội nội bộ",
        inhouse_hiring: "Chi phí tuyển dụng phân bổ",
        outsource_internal: "Phần việc doanh nghiệp vẫn tự làm khi thuê ngoài",
        outsource_extra: "Sản xuất ngoài gói",
        outsource_tools: "Công cụ và phần mềm khi thuê ngoài",
      },
      scopeTitle: "Khối lượng đã nhập",
      covered: { both: "Cả hai phương án", inhouse: "Chỉ đội nội bộ", outsource: "Chỉ thuê ngoài", neither: "Chưa phương án nào" },
      edit: "Sửa số liệu",
    },
    criteriaTitle: "Cách tính",
    criteria: [
      "Chi phí nhân sự của đội nội bộ bằng chi phí mỗi tháng của từng vai trò nhân với phần thời gian dành cho khối lượng đang so sánh.",
      "Tổng mỗi bên bằng tổng các khoản doanh nghiệp đã nhập. Khoản để trống được tính là 0 và được liệt kê ở mục giả định còn thiếu.",
      "Con số chênh lệch chỉ hiện khi hai phương án cùng đảm nhận mọi đầu việc đã nhập, đội nội bộ có vai trò kèm phần thời gian và thuê ngoài có phí gói.",
      "Ngân sách quảng cáo không tính vào bên nào.",
      "Công cụ không có sẵn mức lương, mức giá hay tỷ lệ nào. Mọi con số do doanh nghiệp nhập.",
    ],
    quote: {
      action: "Nhận báo giá theo khối lượng này",
      title: "Nhận báo giá theo khối lượng này",
      lead: "Aegis xem khối lượng doanh nghiệp đã nhập và liên hệ lại để làm rõ phạm vi trước khi báo giá. Các con số chi phí doanh nghiệp đã nhập không được gửi kèm.",
      send: "Gửi yêu cầu báo giá",
      doneTitle: "Đã nhận yêu cầu.",
      doneBody: "Aegis sẽ liên hệ qua kênh bạn để lại để làm rõ phạm vi công việc. Báo giá chỉ được gửi sau khi hai bên thống nhất phạm vi.",
    },
  },
  en: {
    parts: { scope: "Monthly workload", inhouse: "Cost with an in-house team", outsource: "Cost when outsourcing" },
    unit: "Enter every amount in the same currency unit.",
    scope: {
      lead: "Enter the workload you need each month and leave unused rows empty. The two options can only be compared on the same workload: untick an option that would not handle a given item.",
      qty: "Quantity",
      inhouse: "In-house team does it",
      outsource: "Outsourced package includes it",
      items: {
        articles: "Articles",
        videos: "Videos",
        landing: "Landing pages",
        campaigns: "Campaigns",
        meetings: "Meetings",
        revisions: "Revision rounds per deliverable",
        response: "Expected response time (hours)",
        onsite: "On-site days at your office",
      },
      adNote: "Ad spend is left out of both sides, because you pay the same amount either way.",
    },
    inhouse: {
      lead: "Enter each role that works on the workload above. Every role needs a monthly cost and the share of its time spent on this workload.",
      role: "Role {n}",
      name: "Role name",
      nameHint: "For example: content writer",
      monthly: "Monthly cost",
      share: "Share of time on this workload (%)",
      shareHint: "Your own estimate. Enter 100 for someone working on this workload full time.",
      add: "Add a role",
      remove: "Remove this role",
      tools: "Tools and software per month (optional)",
      management: "Management time as a monthly cost (optional)",
      hiring: "Hiring cost spread per month (optional)",
    },
    outsource: {
      lead: "Enter the quote you are considering. The tool has no built-in prices.",
      fee: "Package fee per month",
      internal: "Work you would still do yourself, as a monthly cost (optional)",
      internalHint: "For example: the time of the person who coordinates and approves content.",
      extra: "Production outside the package per month (optional)",
      tools: "Tools and software per month (optional)",
    },
    submit: "Compare costs",
    empty: "Please enter at least one cost to compare.",
    result: {
      inhouseTitle: "In-house team, per month",
      outsourceTitle: "Outsourced, per month",
      lines: {
        staff: "Staff by share of time",
        tools: "Tools and software",
        management: "Management",
        hiring: "Hiring, spread per month",
        fee: "Package fee",
        internal: "Work you still do",
        extra: "Production outside the package",
      },
      unitNote: "Amounts are in the unit you entered.",
      diffTitle: "Difference",
      lower: {
        inhouse: "On the same workload, the in-house team costs {n} less per month.",
        outsource: "On the same workload, outsourcing costs {n} less per month.",
        equal: "On the same workload, both options cost the same.",
      },
      diffNote: "This figure compares cost only. Quality, speed and the risk of replacing people are not part of the calculation.",
      blockedTitle: "The two options cannot be compared yet",
      blockedLead: "The tool does not show a difference until the points below are settled.",
      blockers: {
        no_scope: "No workload was entered, so it is unclear whether both options cover the same amount of work.",
        scope_mismatch: "Some items are handled by only one option. Check the difference in scope before comparing cost.",
        no_roles: "No in-house role was entered.",
        role_share: "At least one role has no share of time for this workload.",
        no_fee: "No outsourced package fee was entered.",
      },
      onlyInhouse: "In-house team only",
      onlyOutsource: "Outsourced only",
      neither: "Neither option",
      gapsTitle: "Missing assumptions",
      gapsLead: "The amounts below were left empty and counted as 0. The real total may be higher.",
      gaps: {
        inhouse_tools: "In-house tools and software",
        inhouse_management: "In-house management time",
        inhouse_hiring: "Hiring cost spread per month",
        outsource_internal: "Work you would still do yourself when outsourcing",
        outsource_extra: "Production outside the package",
        outsource_tools: "Tools and software when outsourcing",
      },
      scopeTitle: "Workload entered",
      covered: { both: "Both options", inhouse: "In-house only", outsource: "Outsourced only", neither: "Neither option" },
      edit: "Edit the numbers",
    },
    criteriaTitle: "How this is calculated",
    criteria: [
      "In-house staff cost is each role's monthly cost multiplied by the share of time spent on the workload being compared.",
      "Each side's total is the sum of the amounts you entered. Empty amounts count as 0 and are listed under missing assumptions.",
      "A difference is shown only when both options cover every item entered, the in-house team has roles with a share of time, and the outsourced side has a package fee.",
      "Ad spend is left out of both sides.",
      "The tool has no built-in salaries, prices or ratios. Every number comes from you.",
    ],
    quote: {
      action: "Get a quote for this workload",
      title: "Get a quote for this workload",
      lead: "Aegis reviews the workload you entered and contacts you to clarify the scope before quoting. The cost figures you entered are not sent.",
      send: "Send quote request",
      doneTitle: "Request received.",
      doneBody: "Aegis will contact you through the channel you left to clarify the scope. A quote is sent only after both sides agree on the scope.",
    },
  },
};
