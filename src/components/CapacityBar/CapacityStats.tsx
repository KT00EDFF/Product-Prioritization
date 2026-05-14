import type { Plan } from "../../types";
import { capacitySegments, committedRange } from "../../utils/capacity";

interface Props {
  plan: Plan;
}

export function CapacityStats({ plan }: Props) {
  const { featurePoints } = capacitySegments(plan);
  const range = committedRange(plan);
  const inPlan = plan.items.filter((i) => i.bucketId === "plan").length;
  const deferred = plan.items.filter((i) => i.bucketId === "deferred").length;

  const fmt = (n: number) => n.toLocaleString(undefined, { maximumFractionDigits: 0 });
  const showRange =
    plan.sizeRangeMultiplier > 1 && range.low !== range.high;

  const toneClass =
    range.state === "over"
      ? "text-rose-700"
      : range.state === "warning"
        ? "text-amber-700"
        : "text-slate-700";

  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-1 text-xs text-slate-600">
      <div className={toneClass}>
        <span className="font-semibold">
          {showRange
            ? `${fmt(range.low)}–${fmt(range.high)} estimated`
            : fmt(range.nominal)}
        </span>{" "}
        <span className="opacity-70">
          of {fmt(featurePoints)} feature pts
        </span>
        {range.state === "warning" && (
          <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium uppercase text-amber-800">
            range warning
          </span>
        )}
        {range.state === "over" && (
          <span className="ml-2 rounded bg-rose-600 px-1.5 py-0.5 text-[10px] font-medium uppercase text-white">
            over
          </span>
        )}
      </div>
      <div>
        <span className="font-medium text-slate-700">{inPlan}</span> in plan
      </div>
      <div>
        <span className="font-medium text-slate-700">{deferred}</span> deferred
      </div>
    </div>
  );
}
