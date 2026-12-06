import type { SiteLang } from "./routes";

/**
 * Tường logo đối tác của bản 2.0: CHỈ logo, không mô tả việc đã làm, không liên kết sang trang dự án.
 *
 * - Logo do chủ dự án gửi (public/brands), giữ MÀU GỐC, nền đã tách (ReThink là hình tròn nên cắt theo hình tròn).
 *   Thương hiệu chưa có file logo thì để `logo: null`, trang hiện tên bằng chữ; KHÔNG tự vẽ logo cho họ.
 * - `h`: chiều cao logo trên máy tính, tính bằng rem. Chỉnh tay từng logo để CÂN THỊ GIÁC (logo chữ ngang thấp, logo khối cao),
 *   không ép mọi logo cùng chiều cao. Điện thoại và bản một hàng tự thu theo tỉ lệ.
 * - Chỉ hiện thương hiệu đã đồng ý cho hiện logo. Không gọi ai là "đối tác chính thức" (đặc biệt VinUni).
 * - Chữ của mục (nhãn, tiêu đề, ô mời) lấy nguyên từ lưới thương hiệu đang chạy trên website chính, không viết mới.
 */
export type Partner = {
  id: string;
  name: Record<SiteLang, string>;
  logo: { src: string; width: number; height: number } | null;
  h: number;
};

export const partners: Partner[] = [
  { id: "vinuniversity", name: { vi: "Văn phòng tuyển sinh VinUniversity", en: "VinUniversity Admissions Office" }, logo: { src: "/brands/vinuniversity.png", width: 335, height: 206 }, h: 4.5 },
  { id: "handle", name: { vi: "Handle Vietnam", en: "Handle Vietnam" }, logo: { src: "/brands/handle.png", width: 220, height: 45 }, h: 2.3 },
  { id: "integritas", name: { vi: "Integritas Vu Legal", en: "Integritas Vu Legal" }, logo: { src: "/brands/integritas-light.png", width: 416, height: 401 }, h: 5.5 },
  { id: "tedx", name: { vi: "TEDxVinUniversity", en: "TEDxVinUniversity" }, logo: { src: "/brands/tedx-vinuniversity.png", width: 454, height: 162 }, h: 3.8 },
  { id: "rethink", name: { vi: "ReThink", en: "ReThink" }, logo: { src: "/brands/rethink.png", width: 420, height: 420 }, h: 5.8 },
  { id: "sophie", name: { vi: "Sophie Academy", en: "Sophie Academy" }, logo: { src: "/brands/sophie.png", width: 785, height: 300 }, h: 3.4 },
  { id: "council", name: { vi: "VinUniversity Student Council", en: "VinUniversity Student Council" }, logo: { src: "/brands/student-council.png", width: 302, height: 303 }, h: 6.6 },
];

export const partnersCopy: Record<SiteLang, { label: string; title: string; next: string; nextLine: string }> = {
  vi: {
    label: "Thương hiệu đã đồng hành",
    title: "Trường học, doanh nghiệp, sự kiện và tổ chức.",
    next: "Thương hiệu của bạn",
    nextLine: "Kể cho Aegis bạn đang xây gì",
  },
  en: {
    label: "Brands we've built with",
    title: "Schools, companies, events and organisations.",
    next: "Your brand next",
    nextLine: "Tell us what you're building",
  },
};
