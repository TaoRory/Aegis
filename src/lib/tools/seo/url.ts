/**
 * Chuẩn hoá địa chỉ khách nhập cho công cụ "Kiểm tra website". Dùng ở cả trình duyệt (báo lỗi ngay) và máy chủ (không tin trình duyệt).
 * Đây là lớp lọc đầu: chỉ nhận trang công khai có tên miền. Việc chặn địa chỉ nội bộ sau khi phân giải DNS do cổng trên VPS đảm nhận.
 */
export type TargetUrl = { ok: true; url: string; host: string } | { ok: false };

const MAX_LENGTH = 2000;
const IPV4 = /^\d{1,3}(\.\d{1,3}){3}$/;
const BLOCKED_SUFFIX = /(^|\.)(localhost|local|internal|lan|home\.arpa)$/;

export function normalizeTargetUrl(input: unknown): TargetUrl {
  if (typeof input !== "string") return { ok: false };
  let value = input.trim();
  if (!value || value.length > MAX_LENGTH || /\s/.test(value)) return { ok: false };
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(value)) value = `https://${value}`;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return { ok: false };
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return { ok: false };
  if (url.username || url.password || url.port) return { ok: false };
  const host = url.hostname.toLowerCase();
  // Trang công khai luôn có tên miền: không nhận địa chỉ IP viết thẳng, tên một nhãn (db, web) hay tên nội bộ
  if (!host.includes(".") || host.startsWith("[") || IPV4.test(host) || BLOCKED_SUFFIX.test(host) || host.endsWith(".")) return { ok: false };
  url.hash = "";
  return { ok: true, url: url.toString(), host };
}
