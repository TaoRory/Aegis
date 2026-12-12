/**
 * Các bước kiểm đầu vào dùng chung cho cổng nhận dữ liệu từ trình duyệt (/api/contact, /api/tools/*).
 * Thuần đọc header và thân yêu cầu: không gọi mạng, không đọc biến môi trường.
 */
export function clientIp(request: Request) {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
}

/** Chỉ nhận yêu cầu từ chính website (khi trình duyệt gửi kèm Origin) */
export function isSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? new URL(request.url).host;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/**
 * Đọc thân JSON là một object, giới hạn kích thước. Trả về mã HTTP khi không hợp lệ:
 * 415 sai Content-Type · 413 quá lớn · 400 không phải JSON object.
 */
export async function readJsonObject(request: Request, maxBytes: number): Promise<{ ok: true; body: Record<string, unknown> } | { ok: false; status: 400 | 413 | 415 }> {
  if (!request.headers.get("content-type")?.includes("application/json")) return { ok: false, status: 415 };
  const declared = Number(request.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > maxBytes) return { ok: false, status: 413 };
  const raw = await request.text();
  if (raw.length > maxBytes) return { ok: false, status: 413 };
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return { ok: false, status: 400 };
    return { ok: true, body: parsed as Record<string, unknown> };
  } catch {
    return { ok: false, status: 400 };
  }
}
