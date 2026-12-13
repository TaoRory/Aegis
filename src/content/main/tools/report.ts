import type { SiteLang } from "../routes";

/**
 * Chữ của email gửi liên kết báo cáo và của trang báo cáo riêng (đề xuất phễu 2026-12-12, mục B10 "Nhận báo cáo").
 * ⚑ NHÁP: do Claude soạn, chờ chủ dự án chỉnh. Cách lưu và gửi ở src/lib/tools/report.ts và report-store.ts.
 * Email chỉ có một việc: đưa liên kết. Không quảng cáo, không mời mua, không ghi giá.
 * {tool} = tên công cụ · {days} = số ngày báo cáo được giữ · {date} = ngày (giờ Việt Nam)
 */
export type ReportCopy = {
  email: { subject: string; intro: string; open: string; keep: string; noLead: string; ignore: string; sign: string };
  page: {
    metaTitle: string;
    kicker: string;
    saved: string;
    expires: string;
    privateNote: string;
    print: string;
    rerun: string;
    loading: string;
    missingTitle: string;
    missingBody: string;
    toTools: string;
  };
};

export const reportCopy: Record<SiteLang, ReportCopy> = {
  vi: {
    email: {
      subject: "Báo cáo {tool} của bạn | Aegis",
      intro: "Bạn vừa yêu cầu gửi báo cáo của công cụ {tool} trên website Aegis. Báo cáo mở được tại liên kết dưới đây.",
      open: "Mở báo cáo",
      keep: "Liên kết này là riêng của bạn và mở được trong {days} ngày. Sau thời hạn đó, bản lưu tự xoá. Ai có liên kết đều xem được báo cáo, nên vui lòng chỉ chuyển tiếp cho người bạn muốn chia sẻ.",
      noLead: "Email này chỉ để gửi liên kết. Aegis không đưa địa chỉ của bạn vào danh sách nhận tin và không chuyển cho nhân viên liên hệ.",
      ignore: "Nếu bạn không yêu cầu báo cáo này, vui lòng bỏ qua email.",
      sign: "Aegis",
    },
    page: {
      metaTitle: "Báo cáo đã lưu | Aegis",
      kicker: "Báo cáo đã lưu",
      saved: "Lưu ngày {date} (giờ Việt Nam).",
      expires: "Liên kết mở được đến ngày {date}. Sau đó bản lưu tự xoá.",
      privateNote: "Đây là liên kết riêng: ai có liên kết đều xem được báo cáo này.",
      print: "In hoặc lưu PDF",
      rerun: "Chạy lại công cụ",
      loading: "Đang mở báo cáo…",
      missingTitle: "Báo cáo này đã hết hạn hoặc không tồn tại.",
      missingBody: "Báo cáo chỉ được giữ trong {days} ngày. Bạn có thể chạy lại công cụ để có kết quả mới.",
      toTools: "Xem các công cụ miễn phí",
    },
  },
  en: {
    email: {
      subject: "Your {tool} report | Aegis",
      intro: "You asked for the report from the {tool} tool on the Aegis website. You can open it with the link below.",
      open: "Open the report",
      keep: "This link is private to you and works for {days} days. After that the saved copy is deleted automatically. Anyone with the link can view the report, so please forward it only to people you want to share it with.",
      noLead: "This email only delivers the link. Aegis does not add your address to a mailing list or pass it to anyone to contact you.",
      ignore: "If you did not ask for this report, please ignore this email.",
      sign: "Aegis",
    },
    page: {
      metaTitle: "Saved report | Aegis",
      kicker: "Saved report",
      saved: "Saved on {date} (Vietnam time).",
      expires: "The link works until {date}. After that the saved copy is deleted automatically.",
      privateNote: "This is a private link: anyone who has it can view this report.",
      print: "Print or save as PDF",
      rerun: "Run the tool again",
      loading: "Opening the report…",
      missingTitle: "This report has expired or does not exist.",
      missingBody: "Reports are kept for {days} days. You can run the tool again to get a new result.",
      toTools: "See the free tools",
    },
  },
};
