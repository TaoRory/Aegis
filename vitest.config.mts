import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/**
 * Kiểm thử đơn vị cho phần logic thuần (bảng địa chỉ, chuyển hướng, lead, markdown, workflow).
 * Không dựng component React ở đây: giao diện do scripts/qa-demo3.mjs (Playwright) kiểm trên bản build thật.
 */
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      // Gói `server-only` ném lỗi ngoài môi trường React Server: thay bằng file rỗng khi kiểm thử
      "server-only": fileURLToPath(new URL("./tests/stubs/empty.ts", import.meta.url)),
    },
  },
  test: { environment: "node", include: ["tests/**/*.test.ts"] },
});
