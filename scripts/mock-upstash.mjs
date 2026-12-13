// Kho GIẢ LẬP Upstash Redis (giao diện REST), chỉ dùng để thử website trên máy: giới hạn tần suất, trần số lượt của công cụ AI
// và kho lưu báo cáo gửi qua email. Dữ liệu nằm trong bộ nhớ, tắt là mất. Không gọi mạng.
//
// Chạy:  node scripts/mock-upstash.mjs 3313
// Rồi build và chạy website với:  UPSTASH_REDIS_REST_URL=http://localhost:3313  UPSTASH_REDIS_REST_TOKEN=khoa-kho-tren-may
//
// Hỗ trợ đúng các lệnh website dùng: INCR, PEXPIRE (có NX), SET (có EX), GET, DEL; gửi một lệnh (POST /) hoặc nhiều lệnh (POST /pipeline).
import { createServer } from "node:http";

const port = Number(process.argv[2] ?? 3313);
const TOKEN = process.env.MOCK_UPSTASH_TOKEN ?? "khoa-kho-tren-may";

/** key → { value: string, expiresAt: number | null } */
const store = new Map();

function entry(key) {
  const item = store.get(key);
  if (item && item.expiresAt !== null && item.expiresAt <= Date.now()) {
    store.delete(key);
    return undefined;
  }
  return item;
}

function run(command) {
  if (!Array.isArray(command) || command.length < 2) return { error: "ERR wrong number of arguments" };
  const [name, key, ...args] = command.map(String);
  switch (name.toUpperCase()) {
    case "INCR": {
      const item = entry(key);
      const value = Number(item?.value ?? 0) + 1;
      store.set(key, { value: String(value), expiresAt: item?.expiresAt ?? null });
      return { result: value };
    }
    case "PEXPIRE": {
      const item = entry(key);
      if (!item) return { result: 0 };
      if (args[1]?.toUpperCase() === "NX" && item.expiresAt !== null) return { result: 0 };
      item.expiresAt = Date.now() + Number(args[0]);
      return { result: 1 };
    }
    case "SET": {
      const seconds = args[1]?.toUpperCase() === "EX" ? Number(args[2]) : null;
      store.set(key, { value: args[0] ?? "", expiresAt: seconds ? Date.now() + seconds * 1000 : null });
      return { result: "OK" };
    }
    case "GET":
      return { result: entry(key)?.value ?? null };
    case "DEL":
      return { result: store.delete(key) ? 1 : 0 };
    default:
      return { error: `ERR unknown command '${name}'` };
  }
}

const send = (res, status, body) => {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
};

createServer((req, res) => {
  const path = (req.url ?? "/").replace(/\/+$/, "") || "/";
  if (req.method !== "POST" || (path !== "/" && path !== "/pipeline")) return send(res, 404, { error: "not_found" });
  if (req.headers.authorization !== `Bearer ${TOKEN}`) return send(res, 401, { error: "Unauthorized" });
  let raw = "";
  req.on("data", (chunk) => (raw += chunk));
  req.on("end", () => {
    let body;
    try {
      body = JSON.parse(raw);
    } catch {
      return send(res, 400, { error: "ERR failed to parse command" });
    }
    if (path === "/pipeline") return send(res, 200, Array.isArray(body) ? body.map(run) : []);
    const out = run(body);
    send(res, out.error ? 400 : 200, out);
  });
}).listen(port, () => console.log(`Kho Upstash giả lập đang nghe ở http://localhost:${port}`));
