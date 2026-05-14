import { useMemo } from "react";
import type { Plan } from "../../types";
import {
  capacitySegments,
  committedRange,
  laneAllocations,
  objectiveById,
} from "../../utils/capacity";

interface Props {
  plan: Plan;
}

export function CapacityBar({ plan }: Props) {
  const seg = capacitySegments(plan);
  const range = committedRange(plan);
  const lanes = useMemo(() => laneAllocations(plan), [plan]);

  const widthPct = (pts: number) =>
    seg.totalPoints > 0 ? (pts / seg.totalPoints) * 100 : 0;

  const ktloPct = widthPct(seg.ktloPoints);
  const techDebtPct = widthPct(seg.techDebtPoints);
  const unplannedPct = widthPct(seg.unplannedPoints);
  const featurePct = widthPct(seg.featurePoints);

  const overflowPoints = Math.max(0, range.nominal - seg.featurePoints);
  const overflowOuterPct = widthPct(overflowPoints);

  const featureFillPct =
    seg.featurePoints > 0
      ? Math.min(100, (range.nominal / seg.featurePoints) * 100)
      : 0;
  const featureFillHighPct =
    seg.featurePoints > 0
      ? Math.min(100, (range.high / seg.featurePoints) * 100)
      : 0;

  return (
    <div className="w-full">
      <div className="relative flex h-12 w-full overflow-hidden rounded-md border border-slate-300 bg-slate-50 shadow-inner">
        <Segment
          widthPct={ktloPct}
          label="KTLO"
          subLabel={`${seg.ktloPoints.toFixed(0)} pts · ${plan.ktloPercent}%`}
          tone="bg-slate-400 text-white"
          title="Keep The Lights On: production support, bug fixes, compliance, on-call. This bucket is consumed before any feature work."
        />
        <Segment
          widthPct={techDebtPct}
          label="Tech Debt"
          subLabel={`${seg.techDebtPoints.toFixed(0)} pts · ${plan.techDebtPercent}%`}
          tone="bg-slate-300 text-slate-900"
          title="Tech debt reserved capacity: refactors, infrastructure cleanup, deprecation work."
        />
        <Segment
          widthPct={unplannedPct}
          label="Unplanned"
          subLabel={`${seg.unplannedPoints.toFixed(0)} pts · ${plan.unplannedReservePercent}%`}
          tone="bg-slate-200 text-slate-700"
          hatched
          title="Unplanned reserve: buffer for incidents, urgent asks, hiring spikes, unknowns."
        />
        <div
          className={`relative flex h-full items-center overflow-hidden border-l border-slate-300 ${
            range.state === "over" ? "bg-rose-50" : "bg-white"
          }`}
          style={{ width: `${featurePct}%` }}
          title={`Feature capacity: ${seg.featurePoints.toFixed(0)} pts`}
        >
          {/* High-range faded extension */}
          <div
            className={`absolute inset-y-0 left-0 ${
              range.state === "over"
                ? "bg-rose-400/40"
                : range.state === "warning"
                  ? "bg-amber-300/40"
                  : "bg-emerald-300/30"
            }`}
            style={{ width: `${featureFillHighPct}%` }}
            aria-hidden
          />
          {/* Nominal fill — colored by objective composition */}
          <div
            className="absolute inset-y-0 left-0 flex h-full"
            style={{ width: `${featureFillPct}%` }}
            aria-hidden
          >
            {lanes.map((lane) => {
              const objective = objectiveById(plan, lane.objectiveId);
              const color = objective?.color ?? "#94a3b8";
              const pct =
                range.nominal > 0 ? (lane.actualPoints / range.nominal) * 100 : 0;
              return (
                <div
                  key={lane.objectiveId ?? "uncat"}
                  style={{ width: `${pct}%`, backgroundColor: color }}
                  className="h-full"
                />
              );
            })}
          </div>
          <span className="relative z-10 px-2 text-xs font-medium text-slate-700">
            Features
          </span>
        </div>
        {overflowOuterPct > 0 && (
          <div
            className="flex h-full items-center justify-center bg-rose-500 text-xs font-semibold text-white"
            style={{ width: `${Math.min(overflowOuterPct, 30)}%` }}
            title={`Over capacity by ${overflowPoints.toFixed(0)} pts`}
          >
            Over
          </div>
        )}
      </div>
    </div>
  );
}

interface SegmentProps {
  widthPct: number;
  label: string;
  subLabel: string;
  tone: string;
  title: string;
  hatched?: boolean;
}

function Segment({ widthPct, label, subLabel, tone, title, hatched }: SegmentProps) {
  return (
    <div
      className={`relative flex h-full flex-col justify-center px-2 ${tone}`}
      style={{ width: `${widthPct}%` }}
      title={title}
    >
      {hatched && (
        <div
          aria-hidden
          className="absolute inset-0 opacity-50"
          style={{
            backgroundImage:
              "repeating-linear-gradient(45deg, transparent, transparent 6px, rgba(0,0,0,0.12) 6px, rgba(0,0,0,0.12) 8px)",
          }}
        />
      )}
      <span className="relative z-10 truncate text-xs font-semibold leading-tight">
        {label}
      </span>
      <span className="relative z-10 truncate text-[10px] leading-tight opacity-90">
        {subLabel}
      </span>
    </div>
  );
}
