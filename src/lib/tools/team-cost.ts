/**
 * Bảng tính "Chi phí đội Marketing": so sánh chi phí mỗi tháng của đội nội bộ và thuê ngoài TRÊN CÙNG khối lượng việc
 * (đề xuất phễu 2026-12-12, mục B9). Thuần logic: chạy được ở trình duyệt, ở máy chủ và trong kiểm thử.
 *
 * - Không có mức lương, giá gói hay tỷ lệ nào do Aegis đặt sẵn: mọi con số do khách nhập, theo đơn vị tiền của khách.
 * - Khoản tuỳ chọn để trống được tính là 0 và ghi vào "giả định còn thiếu" (`gaps`).
 * - Chỉ nêu con số chênh lệch khi hai bên so được với nhau: có khối lượng, không đầu việc nào chỉ một bên đảm nhận,
 *   đội nội bộ có ít nhất một vai trò kèm tỷ lệ thời gian, thuê ngoài có phí gói. Thiếu điều nào thì ghi vào `blockers`.
 * - Công cụ phải đúng cả khi làm nội bộ có lợi hơn cho khách: kết quả chỉ nêu bên nào thấp hơn, không khuyên chọn bên nào.
 * - Ngân sách quảng cáo không tính vào bên nào (khoản này như nhau ở cả hai phương án).
 */
export const COST_VERSION = "cost-v1";

/** Khối lượng mỗi tháng: năm đầu việc đếm được và ba yêu cầu về cách làm việc */
export const COST_SCOPE_IDS = ["articles", "videos", "landing", "campaigns", "meetings", "revisions", "response", "onsite"] as const;
export type CostScopeId = (typeof COST_SCOPE_IDS)[number];

/** `qty`: số lượng khách nhập. `inhouse` / `outsource`: phương án đó có đảm nhận đầu việc này không */
export type CostScopeRow = { qty: number; inhouse: boolean; outsource: boolean };
export type CostScope = Partial<Record<CostScopeId, CostScopeRow>>;

export const COST_MAX_ROLES = 5;

export type CostRole = {
  name: string;
  /** Chi phí mỗi tháng của vai trò (lương và các khoản kèm theo), do khách nhập */
  monthly: number;
  /** Phần thời gian dành cho khối lượng đang so sánh, 0..100. null = chưa nhập */
  share: number | null;
};

/** Khoản tuỳ chọn: null = khách để trống (tính là 0 và ghi vào giả định còn thiếu) */
export type CostInhouse = { roles: CostRole[]; tools: number | null; management: number | null; hiring: number | null };
export type CostOutsource = { fee: number | null; internal: number | null; extra: number | null; tools: number | null };
export type CostInput = { scope: CostScope; inhouse: CostInhouse; outsource: CostOutsource };

export type CostGap = "inhouse_tools" | "inhouse_management" | "inhouse_hiring" | "outsource_internal" | "outsource_extra" | "outsource_tools";
export type CostBlocker = "no_scope" | "scope_mismatch" | "no_roles" | "role_share" | "no_fee";

export type CostResult = {
  inhouse: { staff: number; tools: number; management: number; hiring: number; total: number };
  outsource: { fee: number; internal: number; extra: number; tools: number; total: number };
  /** Các dòng khối lượng có số lượng lớn hơn 0, theo thứ tự của COST_SCOPE_IDS */
  scope: ({ id: CostScopeId } & CostScopeRow)[];
  onlyInhouse: CostScopeId[];
  onlyOutsource: CostScopeId[];
  /** Có số lượng nhưng chưa phương án nào đảm nhận */
  neither: CostScopeId[];
  /** Vai trò có chi phí nhưng chưa có tỷ lệ thời gian (vị trí trong danh sách khách nhập) */
  rolesMissingShare: number[];
  gaps: CostGap[];
  blockers: CostBlocker[];
  comparable: boolean;
  /** Chênh lệch mỗi tháng giữa hai phương án (luôn không âm); null khi chưa so được */
  difference: number | null;
  lower: "inhouse" | "outsource" | "equal" | null;
};

const amount = (value: number | null) => (value !== null && Number.isFinite(value) && value > 0 ? value : 0);
const round = (value: number) => Math.round(value * 100) / 100;

export function compareTeamCost(input: CostInput): CostResult {
  const scope = COST_SCOPE_IDS.flatMap((id) => {
    const row = input.scope[id];
    return row && Number.isFinite(row.qty) && row.qty > 0 ? [{ id, qty: row.qty, inhouse: row.inhouse, outsource: row.outsource }] : [];
  });
  const onlyInhouse = scope.filter((row) => row.inhouse && !row.outsource).map((row) => row.id);
  const onlyOutsource = scope.filter((row) => !row.inhouse && row.outsource).map((row) => row.id);
  const neither = scope.filter((row) => !row.inhouse && !row.outsource).map((row) => row.id);

  const roles = input.inhouse.roles.slice(0, COST_MAX_ROLES).map((role, index) => ({ ...role, index }));
  const paid = roles.filter((role) => amount(role.monthly) > 0);
  const counted = paid.filter((role) => role.share !== null);
  const rolesMissingShare = paid.filter((role) => role.share === null).map((role) => role.index);
  const staff = counted.reduce((sum, role) => sum + (amount(role.monthly) * Math.min(100, Math.max(0, role.share ?? 0))) / 100, 0);

  const inhouse = {
    staff: round(staff),
    tools: amount(input.inhouse.tools),
    management: amount(input.inhouse.management),
    hiring: amount(input.inhouse.hiring),
    total: 0,
  };
  inhouse.total = round(inhouse.staff + inhouse.tools + inhouse.management + inhouse.hiring);

  const outsource = {
    fee: amount(input.outsource.fee),
    internal: amount(input.outsource.internal),
    extra: amount(input.outsource.extra),
    tools: amount(input.outsource.tools),
    total: 0,
  };
  outsource.total = round(outsource.fee + outsource.internal + outsource.extra + outsource.tools);

  const gaps: CostGap[] = [];
  if (input.inhouse.tools === null) gaps.push("inhouse_tools");
  if (input.inhouse.management === null) gaps.push("inhouse_management");
  if (input.inhouse.hiring === null) gaps.push("inhouse_hiring");
  if (input.outsource.internal === null) gaps.push("outsource_internal");
  if (input.outsource.extra === null) gaps.push("outsource_extra");
  if (input.outsource.tools === null) gaps.push("outsource_tools");

  const blockers: CostBlocker[] = [];
  if (scope.length === 0) blockers.push("no_scope");
  if (onlyInhouse.length > 0 || onlyOutsource.length > 0) blockers.push("scope_mismatch");
  if (counted.length === 0 && rolesMissingShare.length === 0) blockers.push("no_roles");
  if (rolesMissingShare.length > 0) blockers.push("role_share");
  if (outsource.fee === 0) blockers.push("no_fee");

  const comparable = blockers.length === 0;
  const difference = comparable ? round(Math.abs(inhouse.total - outsource.total)) : null;
  const lower = !comparable ? null : difference === 0 ? "equal" : inhouse.total < outsource.total ? "inhouse" : "outsource";

  return { inhouse, outsource, scope, onlyInhouse, onlyOutsource, neither, rolesMissingShare, gaps, blockers, comparable, difference, lower };
}

const MAX_AMOUNT = 1e13;

function readNumber(value: unknown, max: number): number | null {
  const n = typeof value === "number" ? value : NaN;
  return Number.isFinite(n) && n >= 0 && n <= max ? n : null;
}

/** Đọc dữ liệu vào của bảng tính từ nguồn không tin cậy (bản báo cáo khách gửi lên để lưu): sai kiểu thì coi như để trống */
export function normalizeCostInput(raw: unknown): CostInput {
  const object = (value: unknown): Record<string, unknown> => (value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {});
  const source = object(raw);
  const scopeRaw = object(source.scope);
  const inhouse = object(source.inhouse);
  const outsource = object(source.outsource);

  const scope: CostScope = {};
  for (const id of COST_SCOPE_IDS) {
    const row = object(scopeRaw[id]);
    const qty = readNumber(row.qty, 1_000_000) ?? 0;
    if (qty > 0) scope[id] = { qty, inhouse: row.inhouse === true, outsource: row.outsource === true };
  }

  const roles: CostRole[] = (Array.isArray(inhouse.roles) ? inhouse.roles : []).slice(0, COST_MAX_ROLES).map((item) => {
    const role = object(item);
    return {
      name: typeof role.name === "string" ? role.name.trim().replace(/\s+/g, " ").slice(0, 80) : "",
      monthly: readNumber(role.monthly, MAX_AMOUNT) ?? 0,
      share: readNumber(role.share, 100),
    };
  });

  return {
    scope,
    inhouse: { roles, tools: readNumber(inhouse.tools, MAX_AMOUNT), management: readNumber(inhouse.management, MAX_AMOUNT), hiring: readNumber(inhouse.hiring, MAX_AMOUNT) },
    outsource: {
      fee: readNumber(outsource.fee, MAX_AMOUNT),
      internal: readNumber(outsource.internal, MAX_AMOUNT),
      extra: readNumber(outsource.extra, MAX_AMOUNT),
      tools: readNumber(outsource.tools, MAX_AMOUNT),
    },
  };
}
