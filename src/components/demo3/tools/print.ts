/**
 * In hoặc lưu PDF trang kết quả. Mở mọi mục gập (<details>) trong vùng kết quả trước khi in để bản in đủ nội dung;
 * trạng thái mở/đóng của <details> do trình duyệt giữ (React không quản), nên đặt trực tiếp là an toàn.
 */
export function printResult(root: HTMLElement | null) {
  root?.querySelectorAll("details").forEach((item) => {
    item.open = true;
  });
  window.print();
}
