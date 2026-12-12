import type { TechAnswer, TechBand, TechGroupId, TechQuestionId } from "@/lib/tools/technology";

import type { SiteLang } from "../routes";

/**
 * Chữ của công cụ "Kiểm tra công nghệ" (bảng hỏi về vận hành và công nghệ, đề xuất phễu 2026-12-12, mục B4 đến B6).
 * ⚑ NHÁP: câu hỏi và lựa chọn theo bảng của đề xuất; lời khuyên tự làm do Claude soạn, chờ chủ dự án chỉnh.
 * Cách chấm nằm ở src/lib/tools/technology.ts; file này chỉ có chữ và giá trị của từng lựa chọn.
 * Không nhắc sản phẩm chưa mở trên website, không suy ra số nhân sự cần cắt giảm.
 */
type Option = { value: TechAnswer; label: string };

export type TechQuestionCopy = {
  /** Số thứ tự hiển thị (06 đến 14, theo bảng của đề xuất) */
  no: string;
  title: string;
  /** Tên ngắn dùng trong kết quả và trong tin gửi cho đội Aegis */
  short: string;
  options: Option[];
  /** Một việc doanh nghiệp tự làm được khi câu này chưa đạt điểm tối đa */
  tip: string;
};

export type TechCopy = {
  parts: { context: string; tasks: string; readiness: string; cost: string };
  context: {
    industry: string;
    industryHint: string;
    size: string;
    sizes: string[];
    goal: string;
    goals: string[];
  };
  tasks: {
    title: string;
    lead: string;
    name: string;
    nameHint: string;
    minutes: string;
    times: string;
    people: string;
    ratio: string;
    ratioHint: string;
    add: string;
    remove: string;
    review: string;
    reviewHint: string;
  };
  cost: { title: string; hint: string };
  questions: Record<TechQuestionId, TechQuestionCopy>;
  unknown: string;
  submit: string;
  incomplete: string;
  groups: Record<TechGroupId, string>;
  bands: Record<TechBand, string>;
  result: {
    hoursTitle: string;
    /** Đơn vị đứng sau con số giờ tiết kiệm */
    savedUnit: string;
    scoreTitle: string;
    /** {n} = số thứ tự của việc */
    taskLegend: string;
    /** {n} = giờ mỗi tháng */
    current: string;
    saved: string;
    /** {n} = giờ tăng thêm */
    negative: string;
    noRatio: string;
    noTasks: string;
    /** {v} = số tiền đã định dạng */
    value: string;
    valueNote: string;
    groupsTitle: string;
    notMeasured: string;
    tipTitle: string;
    restoreNote: string;
    edit: string;
  };
  criteria: string[];
};

const scale = (labels: [string, string, string], unknown: string | null): Option[] => [
  { value: 0, label: labels[0] },
  { value: 1, label: labels[1] },
  { value: 2, label: labels[2] },
  ...(unknown ? [{ value: "unknown" as const, label: unknown }] : []),
];

const VI_UNKNOWN = "Chưa biết";
const EN_UNKNOWN = "Not sure";

export const techCopy: Record<SiteLang, TechCopy> = {
  vi: {
    parts: { context: "Về doanh nghiệp", tasks: "Công việc lặp lại", readiness: "Mức độ sẵn sàng", cost: "Chi phí thời gian" },
    context: {
      industry: "Doanh nghiệp hoạt động trong ngành nào?",
      industryHint: "Ví dụ: bán lẻ, giáo dục, dịch vụ",
      size: "Doanh nghiệp có bao nhiêu người?",
      sizes: ["1 đến 10", "11 đến 50", "51 đến 200", "Trên 200"],
      goal: "Doanh nghiệp muốn cải thiện việc gì nhất trong tháng tới?",
      goals: ["Thời gian", "Chi phí", "Doanh thu", "Độ ổn định"],
    },
    tasks: {
      title: "Công việc lặp lại nào đang chiếm nhiều giờ nhất?",
      lead: "Nêu tối đa ba việc riêng biệt. Mỗi việc cho biết thời gian một lần làm, số lần mỗi tháng và số người cùng làm.",
      name: "Tên công việc",
      nameHint: "Ví dụ: lập báo cáo bán hàng",
      minutes: "Phút mỗi lần",
      times: "Số lần mỗi tháng",
      people: "Số người cùng làm",
      ratio: "Phần có thể bỏ hoặc tự động (%)",
      ratioHint: "Doanh nghiệp tự ước tính. Bỏ trống nếu chưa rõ.",
      add: "Thêm một việc",
      remove: "Bỏ việc này",
      review: "Thời gian kiểm tra lại kết quả tự động mỗi tháng (giờ)",
      reviewHint: "Việc tự động vẫn cần người kiểm tra. Bỏ trống thì tính là 0.",
    },
    cost: {
      title: "Chi phí nhân sự trung bình mỗi giờ là bao nhiêu?",
      hint: "Không bắt buộc. Nhập theo đơn vị tiền doanh nghiệp đang dùng. Bỏ qua thì kết quả chỉ hiện số giờ.",
    },
    questions: {
      q06: {
        no: "06",
        title: "Thông tin khách hàng có phải nhập lại ở nhiều nơi không?",
        short: "Nhập lại thông tin khách hàng",
        options: scale(["Thường xuyên", "Đôi khi", "Không"], VI_UNKNOWN),
        tip: "Liệt kê những nơi cùng một thông tin khách hàng đang được nhập, rồi chọn một nơi làm nguồn chính.",
      },
      q07: {
        no: "07",
        title: "Mất bao lâu để có báo cáo phục vụ quyết định?",
        short: "Thời gian có báo cáo",
        options: scale(["Trên một ngày", "Trong ngày", "Xem được ngay"], VI_UNKNOWN),
        tip: "Chọn báo cáo được dùng thường xuyên nhất, ghi lại từng bước tạo ra nó và tìm bước chậm nhất.",
      },
      q08: {
        no: "08",
        title: "Số liệu giữa các bộ phận có được đối chiếu không?",
        short: "Đối chiếu số liệu giữa các bộ phận",
        options: scale(["Không", "Khi có lỗi", "Theo lịch định kỳ"], VI_UNKNOWN),
        tip: "Chọn một chỉ số chung, ví dụ số đơn hàng, và đối chiếu giữa hai bộ phận mỗi tuần một lần.",
      },
      q09: {
        no: "09",
        title: "Có công cụ trả phí nào bị trùng chức năng hoặc ít dùng không?",
        short: "Công cụ trả phí trùng hoặc ít dùng",
        options: scale(["Có", "Nghi ngờ là có", "Đã rà soát và xử lý"], VI_UNKNOWN),
        tip: "Lập danh sách phần mềm đang trả phí, ghi người dùng chính và lần dùng gần nhất của từng phần mềm.",
      },
      q10: {
        no: "10",
        title: "Có người rà soát phí phần mềm định kỳ không?",
        short: "Rà soát phí phần mềm",
        options: scale(["Chưa có", "Tùy lúc", "Theo lịch"], VI_UNKNOWN),
        tip: "Giao một người rà soát hoá đơn phần mềm mỗi quý.",
      },
      q11: {
        no: "11",
        title: "Quy trình tự động hoặc AI có người kiểm tra đầu ra không?",
        short: "Kiểm tra đầu ra của tự động hoá và AI",
        options: [...scale(["Chưa", "Đôi khi", "Luôn có"], null), { value: "na", label: "Chưa dùng tự động hoá hay AI" }, { value: "unknown", label: VI_UNKNOWN }],
        tip: "Chỉ định người duyệt đầu ra cho từng quy trình tự động trước khi kết quả đến tay khách hàng.",
      },
      q12: {
        no: "12",
        title: "Quy trình quan trọng có tài liệu bàn giao không?",
        short: "Tài liệu bàn giao quy trình",
        options: scale(["Chưa có", "Có một phần", "Đủ và đã thử bàn giao"], VI_UNKNOWN),
        tip: "Viết tài liệu một trang cho quy trình quan trọng nhất và nhờ một người khác làm theo.",
      },
      q13: {
        no: "13",
        title: "Khi hệ thống dừng, ai nhận cảnh báo và xử lý?",
        short: "Người xử lý khi hệ thống dừng",
        options: scale(["Chưa rõ", "Chỉ có một người", "Có người dự phòng"], null),
        tip: "Ghi rõ ai nhận cảnh báo và ai thay thế khi người đó vắng mặt.",
      },
      q14: {
        no: "14",
        title: "Có thể khôi phục dữ liệu khi công cụ gặp sự cố không?",
        short: "Khôi phục dữ liệu",
        options: scale(["Chưa có bản sao lưu", "Có sao lưu nhưng chưa thử khôi phục", "Đã thử khôi phục và xác minh"], VI_UNKNOWN),
        tip: "Thử khôi phục một bản sao lưu vào môi trường thử để biết dữ liệu có dùng lại được không.",
      },
    },
    unknown: VI_UNKNOWN,
    submit: "Ước tính thời gian tiết kiệm",
    incomplete: "Còn {n} câu chưa trả lời. Có thể chọn “Chưa biết” nếu chưa rõ.",
    groups: {
      efficiency: "Hiệu suất",
      data: "Chất lượng dữ liệu",
      tools: "Chi phí công cụ",
      control: "Kiểm soát quy trình",
      resilience: "Khả năng phục hồi",
    },
    bands: {
      low: "Nên ưu tiên xử lý việc có ảnh hưởng lớn nhất trước.",
      mid: "Nên chọn một việc để thử cải thiện.",
      high: "Nền tảng tương đối tốt. Nên rà soát các trường hợp ngoại lệ.",
    },
    result: {
      hoursTitle: "Thời gian",
      savedUnit: "giờ mỗi tháng có thể tiết kiệm",
      scoreTitle: "Mức độ sẵn sàng",
      taskLegend: "Việc {n}",
      current: "Các việc đã khai đang chiếm khoảng {n} giờ mỗi tháng.",
      saved: "Có thể tiết kiệm khoảng {n} giờ mỗi tháng, sau khi trừ thời gian kiểm tra lại.",
      negative: "Với các con số đã nhập, cách làm mới tốn thêm khoảng {n} giờ mỗi tháng. Nên giữ cách làm hiện tại.",
      noRatio: "Nhập phần có thể bỏ hoặc tự động của từng việc để ước tính số giờ tiết kiệm.",
      noTasks: "Chưa khai công việc lặp lại nào, nên chưa ước tính được thời gian.",
      value: "Giá trị thời gian tương ứng: khoảng {v} mỗi tháng, theo đơn vị tiền doanh nghiệp đã nhập.",
      valueNote: "Đây là giá trị của thời gian được giải phóng, không phải khoản cắt giảm nhân sự.",
      groupsTitle: "Mức độ sẵn sàng theo nhóm",
      notMeasured: "Chưa đo",
      tipTitle: "Một việc doanh nghiệp có thể tự làm",
      restoreNote: "Lưu ý: doanh nghiệp chưa từng thử khôi phục dữ liệu. Điểm cao không thay được việc thử này.",
      edit: "Sửa câu trả lời",
    },
    criteria: [
      "Năm nhóm, tổng 100: hiệu suất 25, chất lượng dữ liệu 20, chi phí công cụ 15, kiểm soát quy trình 20, khả năng phục hồi 20.",
      "Mỗi câu được 0, 1 hoặc 2 điểm theo thứ tự lựa chọn. Các câu trong một nhóm có trọng số bằng nhau.",
      "Câu không áp dụng được loại khỏi mẫu. Câu “Chưa biết” được tính là thiếu dữ liệu.",
      "Điểm tổng chỉ hiển thị khi đã trả lời được từ 70% trọng số.",
      "Giờ tiết kiệm = (phút × số lần × số người ÷ 60) × phần tự động, trừ thời gian kiểm tra lại.",
    ],
  },
  en: {
    parts: { context: "About your business", tasks: "Repetitive work", readiness: "Readiness", cost: "Cost of time" },
    context: {
      industry: "Which industry are you in?",
      industryHint: "For example: retail, education, services",
      size: "How many people work at your business?",
      sizes: ["1 to 10", "11 to 50", "51 to 200", "Over 200"],
      goal: "What do you most want to improve next month?",
      goals: ["Time", "Cost", "Revenue", "Stability"],
    },
    tasks: {
      title: "Which repetitive tasks take the most hours?",
      lead: "List up to three separate tasks. For each, give the time per run, runs per month and the number of people involved.",
      name: "Task name",
      nameHint: "For example: preparing the sales report",
      minutes: "Minutes per run",
      times: "Runs per month",
      people: "People involved",
      ratio: "Share that could be removed or automated (%)",
      ratioHint: "Your own estimate. Leave empty if you are not sure.",
      add: "Add a task",
      remove: "Remove this task",
      review: "Time spent reviewing automated output each month (hours)",
      reviewHint: "Automated work still needs a person to check it. Empty counts as 0.",
    },
    cost: {
      title: "What is your average staff cost per hour?",
      hint: "Optional. Use your own currency. Skip it and the result shows hours only.",
    },
    questions: {
      q06: {
        no: "06",
        title: "Is customer information re-entered in more than one place?",
        short: "Re-entering customer information",
        options: scale(["Often", "Sometimes", "No"], EN_UNKNOWN),
        tip: "List every place the same customer information is entered, then pick one as the source of truth.",
      },
      q07: {
        no: "07",
        title: "How long does it take to get a report you can decide on?",
        short: "Time to get a report",
        options: scale(["More than a day", "Within the day", "Available right away"], EN_UNKNOWN),
        tip: "Take the report you use most, write down each step that produces it and find the slowest one.",
      },
      q08: {
        no: "08",
        title: "Are figures reconciled between departments?",
        short: "Reconciling figures between departments",
        options: scale(["No", "Only when something breaks", "On a schedule"], EN_UNKNOWN),
        tip: "Pick one shared metric, such as order count, and reconcile it between two departments once a week.",
      },
      q09: {
        no: "09",
        title: "Are there paid tools that overlap or are rarely used?",
        short: "Overlapping or unused paid tools",
        options: scale(["Yes", "Probably", "Reviewed and resolved"], EN_UNKNOWN),
        tip: "List the software you pay for, with the main user and the last time each one was used.",
      },
      q10: {
        no: "10",
        title: "Does someone review software costs regularly?",
        short: "Reviewing software costs",
        options: scale(["No one", "Now and then", "On a schedule"], EN_UNKNOWN),
        tip: "Give one person the job of reviewing software invoices every quarter.",
      },
      q11: {
        no: "11",
        title: "Does a person check the output of automated or AI workflows?",
        short: "Checking automation and AI output",
        options: [...scale(["No", "Sometimes", "Always"], null), { value: "na", label: "We don't use automation or AI yet" }, { value: "unknown", label: EN_UNKNOWN }],
        tip: "Name a reviewer for each automated workflow before its output reaches customers.",
      },
      q12: {
        no: "12",
        title: "Do your key processes have handover documentation?",
        short: "Process handover documentation",
        options: scale(["None", "Partly", "Complete and tested"], EN_UNKNOWN),
        tip: "Write a one-page guide for your most important process and ask someone else to follow it.",
      },
      q13: {
        no: "13",
        title: "When a system stops, who gets the alert and fixes it?",
        short: "Who handles an outage",
        options: scale(["Unclear", "Only one person", "There is a backup person"], null),
        tip: "Write down who receives alerts and who steps in when that person is away.",
      },
      q14: {
        no: "14",
        title: "Can you restore your data when a tool fails?",
        short: "Restoring data",
        options: scale(["No backup yet", "Backups exist but a restore was never tested", "Restore tested and verified"], EN_UNKNOWN),
        tip: "Restore one backup into a test environment to confirm the data is usable.",
      },
    },
    unknown: EN_UNKNOWN,
    submit: "Estimate time saved",
    incomplete: "{n} questions are still unanswered. Choose “Not sure” if you don't know.",
    groups: {
      efficiency: "Efficiency",
      data: "Data quality",
      tools: "Tool costs",
      control: "Process control",
      resilience: "Resilience",
    },
    bands: {
      low: "Start with the issue that has the largest impact.",
      mid: "Pick one thing to try improving.",
      high: "The foundation is fairly solid. Review the exceptions.",
    },
    result: {
      hoursTitle: "Time",
      savedUnit: "hours you could save each month",
      scoreTitle: "Readiness",
      taskLegend: "Task {n}",
      current: "The tasks you listed take about {n} hours each month.",
      saved: "You could save about {n} hours each month, after review time.",
      negative: "With the numbers you entered, the new way would take about {n} more hours each month. Keep the current way of working.",
      noRatio: "Enter the share of each task that could be removed or automated to estimate hours saved.",
      noTasks: "No repetitive tasks were listed, so time could not be estimated.",
      value: "Equivalent value of that time: about {v} each month, in the currency you entered.",
      valueNote: "This is the value of time freed up, not a staff reduction.",
      groupsTitle: "Readiness by area",
      notMeasured: "Not measured",
      tipTitle: "One thing you can do yourself",
      restoreNote: "Note: you have never tested a data restore. A high score does not replace that test.",
      edit: "Edit answers",
    },
    criteria: [
      "Five areas, 100 in total: efficiency 25, data quality 20, tool costs 15, process control 20, resilience 20.",
      "Each question scores 0, 1 or 2 in the order of its options. Questions in the same area carry equal weight.",
      "Questions that do not apply are removed. “Not sure” counts as missing data.",
      "The overall score is shown only when at least 70% of the weight has been answered.",
      "Hours saved = (minutes × runs × people ÷ 60) × automated share, minus review time.",
    ],
  },
};
