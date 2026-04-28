import type { ReactNode } from "react";

interface Props {
  widthPercent: number;
  className?: string;
  title?: string;
  label?: ReactNode;
  children?: ReactNode;
}

export default function Segment({
  widthPercent,
  className,
  title,
  label,
  children,
}: Props) {
  return (
    <div
      className={`relative h-full overflow-hidden first:rounded-l-lg last:rounded-r-lg ${className ?? ""}`}
      style={{ width: `${Math.max(0, widthPercent)}%` }}
      title={title}
    >
      {label && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-1 text-[11px] font-semibold uppercase tracking-wider drop-shadow-sm">
          {label}
        </div>
      )}
      {children}
    </div>
  );
}
