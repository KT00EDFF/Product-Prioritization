interface Props {
  color: string;
  actualPercent: number;
  targetPercent: number;
}

export default function MiniAllocationBar({
  color,
  actualPercent,
  targetPercent,
}: Props) {
  const actualClamped = Math.max(0, Math.min(100, actualPercent));
  const targetClamped = Math.max(0, Math.min(100, targetPercent));
  const isOver = actualPercent > targetPercent + 0.5;
  const isUnder = actualPercent < targetPercent - 0.5;

  return (
    <div className="flex items-center gap-2" title={`Target ${targetPercent.toFixed(0)}% · Actual ${actualPercent.toFixed(0)}%`}>
      <div className="relative h-2.5 w-40 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
        {/* Target marker as a translucent block */}
        <div
          className="absolute inset-y-0 left-0 bg-slate-300 dark:bg-slate-600"
          style={{ width: `${targetClamped}%` }}
          aria-hidden="true"
        />
        {/* Actual fill */}
        <div
          className="absolute inset-y-0 left-0"
          style={{
            width: `${actualClamped}%`,
            backgroundColor: color,
            opacity: 0.95,
          }}
          aria-hidden="true"
        />
        {/* Target tick on top */}
        <div
          className="absolute inset-y-0 w-0.5 bg-slate-700 dark:bg-slate-200"
          style={{ left: `calc(${targetClamped}% - 1px)` }}
          aria-hidden="true"
        />
      </div>
      <span
        className={`shrink-0 text-xs tabular-nums ${
          isOver
            ? "text-amber-600 dark:text-amber-400"
            : isUnder
              ? "text-slate-500"
              : "text-emerald-600 dark:text-emerald-400"
        }`}
      >
        {actualPercent.toFixed(0)}% / {targetPercent.toFixed(0)}%
      </span>
    </div>
  );
}
