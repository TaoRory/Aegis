/**
 * Đọc một con số do khách gõ vào ô nhập (giờ, số lần, số tiền). Nhận cả cách viết Việt Nam lẫn quốc tế:
 * "75.000" và "75,000" là bảy mươi lăm nghìn; "1.234,5" và "1,234.5" là 1234,5; "2,5" và "2.5" là 2,5.
 * Quy tắc khi chỉ có MỘT loại dấu: xuất hiện nhiều lần, hoặc một lần và theo sau đúng ba chữ số, thì là dấu ngăn nghìn;
 * còn lại là dấu thập phân. Không đọc được, hoặc không dương, thì trả 0.
 */
export function parseAmount(raw: string): number {
  const text = raw.trim().replace(/[\s\u00a0_]/g, "");
  if (!/^\d[\d.,]*$/.test(text)) return 0;
  const dots = text.split(".").length - 1;
  const commas = text.split(",").length - 1;
  let normal = text;
  if (dots > 0 && commas > 0) {
    const decimal = text.lastIndexOf(".") > text.lastIndexOf(",") ? "." : ",";
    normal = text
      .split(decimal === "." ? "," : ".")
      .join("")
      .replace(decimal, ".");
  } else if (dots + commas > 0) {
    const mark = dots > 0 ? "." : ",";
    const tail = text.slice(text.lastIndexOf(mark) + 1);
    normal = dots + commas > 1 || tail.length === 3 ? text.split(mark).join("") : text.replace(mark, ".");
  }
  const value = Number(normal);
  return Number.isFinite(value) && value > 0 ? value : 0;
}

/** Ô không bắt buộc: để trống thì trả null (khác với nhập 0) */
export const parseOptional = (raw: string): number | null => (raw.trim() === "" ? null : parseAmount(raw));
