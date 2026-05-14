import { SIZE_ORDER, type TShirtSize } from "../../types";

interface Props {
  size: TShirtSize;
  points: number;
  onChange?: (size: TShirtSize) => void;
}

const TONE: Record<TShirtSize, string> = {
  XS: "bg-slate-100 text-slate-700",
  S: "bg-sky-100 text-sky-800",
  M: "bg-emerald-100 text-emerald-800",
  L: "bg-amber-100 text-amber-800",
  XL: "bg-rose-100 text-rose-800",
};

export function SizeBadge({ size, points, onChange }: Props) {
  if (!onChange) {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium ${TONE[size]}`}
      >
        <span>{size}</span>
        <span className="opacity-70">·</span>
        <span className="tabular-nums">{points}</span>
      </span>
    );
  }
  return (
    <label className="relative inline-flex">
      <span
        className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium ${TONE[size]} hover:ring-1 hover:ring-slate-300`}
      >
        <span>{size}</span>
        <span className="opacity-70">·</span>
        <span className="tabular-nums">{points}</span>
      </span>
      <select
        value={size}
        onChange={(e) => onChange(e.target.value as TShirtSize)}
        aria-label="Item size"
        className="absolute inset-0 cursor-pointer opacity-0"
      >
        {SIZE_ORDER.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
    </label>
  );
}
