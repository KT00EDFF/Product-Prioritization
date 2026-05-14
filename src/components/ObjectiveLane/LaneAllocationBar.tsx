interface Props {
  color: string;
  /** 0..1 */
  actualPercent: number;
  /** 0..1 */
  targetPercent: number;
}

export function LaneAllocationBar({ color, actualPercent, targetPercent }: Props) {
  const scaleMax = Math.max(actualPercent, targetPercent, 0.1) * 1.15;
  const actualPx = Math.min(100, (actualPercent / scaleMax) * 100);
  const targetPx = Math.min(100, (targetPercent / scaleMax) * 100);
  const over = actualPercent > targetPercent && targetPercent > 0;
  const under = actualPercent < targetPercent && targetPercent > 0;

  return (
    <div className="flex items-center gap-2">
      <div className="relative h-2 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className="absolute inset-y-0 left-0 rounded-full"
          style={{ width: `${actualPx}%`, backgroundColor: color }}
        />
        {targetPercent > 0 && (
          <div
            className="absolute inset-y-0 w-px bg-slate-700"
            style={{ left: `${targetPx}%` }}
            aria-label="target allocation"
            title="Target allocation"
          />
        )}
      </div>
      <div className="shrink-0 text-[10px] tabular-nums text-slate-500">
        {Math.round(actualPercent * 100)}%
        {targetPercent > 0 && (
          <span className={over ? "text-rose-600" : under ? "text-amber-600" : ""}>
            {" "}
            / {Math.round(targetPercent * 100)}%
          </span>
        )}
      </div>
    </div>
  );
}
