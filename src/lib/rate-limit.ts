import "server-only";

/**
 * Giới hạn tần suất: tối đa `limit` lần trong `windowMs` cho mỗi khoá.
 *
 * - Có UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN: đếm trên Upstash Redis (gọi REST bằng fetch, không cần SDK),
 *   nên giới hạn đúng trên mọi phiên bản máy chủ. Cửa sổ cố định: lần đầu của khoá đặt hạn, hết hạn thì đếm lại.
 * - Không có, hoặc Upstash lỗi: đếm trong bộ nhớ của từng phiên bản máy chủ ("cố hết sức", đủ chặn gửi dồn dập từ một nguồn).
 *   Chọn đếm trong bộ nhớ khi kho chung lỗi (thay vì chặn hết) để một sự cố của kho không làm form ngừng nhận.
 */
const buckets = new Map<string, number[]>();

function memoryLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const recent = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);

  if (recent.length >= limit) {
    buckets.set(key, recent);
    return false;
  }

  recent.push(now);
  buckets.set(key, recent);

  // Dọn bớt khóa cũ để Map không phình mãi
  if (buckets.size > 5000) {
    for (const [k, times] of buckets) {
      if (times.every((t) => now - t >= windowMs)) buckets.delete(k);
    }
  }
  return true;
}

/** Trả về số lần đã đếm trong cửa sổ hiện tại, hoặc null nếu không dùng được Upstash */
async function upstashCount(key: string, windowMs: number): Promise<number | null> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  try {
    const response = await fetch(`${url.replace(/\/$/, "")}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      // NX: chỉ đặt hạn khi khoá chưa có hạn, để cửa sổ không bị kéo dài mỗi lần gọi
      body: JSON.stringify([
        ["INCR", key],
        ["PEXPIRE", key, String(windowMs), "NX"],
      ]),
      signal: AbortSignal.timeout(2_000),
      cache: "no-store",
    });
    if (!response.ok) return null;
    const data: unknown = await response.json();
    const count = Array.isArray(data) ? (data[0] as { result?: unknown } | undefined)?.result : undefined;
    return typeof count === "number" ? count : null;
  } catch {
    return null;
  }
}

export async function rateLimit(key: string, limit: number, windowMs: number): Promise<boolean> {
  const count = await upstashCount(`rl:${key}`, windowMs);
  if (count !== null) return count <= limit;
  return memoryLimit(key, limit, windowMs);
}

/**
 * Đếm trên kho chung và KHÔNG lùi về đếm trong bộ nhớ: trả null khi kho chưa cấu hình hoặc lỗi, để nơi gọi tự chặn.
 * Dùng cho trần số lượt của cả website (công cụ gọi AI tốn phí theo lượt): đếm lệch giữa các phiên bản máy chủ là không chấp nhận được.
 */
export async function sharedCount(key: string, windowMs: number): Promise<number | null> {
  return upstashCount(`rl:${key}`, windowMs);
}
