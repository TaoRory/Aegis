/**
 * Ô nhập một dòng dùng chung cho các công cụ miễn phí (nhãn, ô nhập, gợi ý). Ô số dùng bàn phím số trên điện thoại
 * nhưng vẫn là ô chữ, để khách gõ được dấu ngăn nghìn theo thói quen (đọc bằng parseAmount, src/lib/tools/number.ts).
 */
export function TextField({
  id,
  label,
  value,
  onChange,
  hint,
  placeholder,
  numeric,
  area,
  maxLength,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  placeholder?: string;
  numeric?: boolean;
  /** Ô nhiều dòng */
  area?: boolean;
  maxLength?: number;
}) {
  const shared = {
    id,
    placeholder,
    value,
    maxLength,
    "aria-describedby": hint ? `${id}-hint` : undefined,
    className: "d3-tool-input",
  };
  return (
    <div className="d3-tool-field">
      <label htmlFor={id}>{label}</label>
      {area ? (
        <textarea {...shared} rows={3} onChange={(event) => onChange(event.target.value)} />
      ) : (
        <input {...shared} type="text" inputMode={numeric ? "decimal" : undefined} autoComplete="off" onChange={(event) => onChange(event.target.value)} />
      )}
      {hint && (
        <p id={`${id}-hint`} className="d3-tool-hint">
          {hint}
        </p>
      )}
    </div>
  );
}
