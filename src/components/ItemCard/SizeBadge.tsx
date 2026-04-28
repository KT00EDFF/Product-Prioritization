import { useEffect, useRef, useState } from "react";
import type { Size } from "../../types";
import { SIZE_ORDER } from "../../utils/sizing";

interface Props {
  size: Size;
  onChange: (size: Size) => void;
  disabled?: boolean;
}

export default function SizeBadge({ size, onChange, disabled }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener("mousedown", handler);
    return () => window.removeEventListener("mousedown", handler);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={(e) => {
          e.stopPropagation();
          if (!disabled) setOpen((o) => !o);
        }}
        onPointerDown={(e) => e.stopPropagation()}
        className="rounded-md bg-slate-200 dark:bg-slate-700 px-2 py-0.5 text-xs font-semibold tracking-wide text-slate-700 dark:text-slate-100 hover:bg-slate-300 dark:hover:bg-slate-600 disabled:cursor-not-allowed"
        aria-label={`Size ${size}, click to change`}
      >
        {size}
      </button>
      {open && (
        <div
          className="absolute right-0 z-30 mt-1 flex gap-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1 shadow-lg animate-fade-in"
          onPointerDown={(e) => e.stopPropagation()}
        >
          {SIZE_ORDER.map((s) => (
            <button
              key={s}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onChange(s);
                setOpen(false);
              }}
              className={`rounded px-2 py-0.5 text-xs font-semibold ${
                s === size
                  ? "bg-slate-800 text-white dark:bg-slate-100 dark:text-slate-900"
                  : "text-slate-700 dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
