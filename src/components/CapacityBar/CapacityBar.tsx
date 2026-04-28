import { useMemo } from "react";
import {
  selectCommittedTotals,
  selectDeferredItems,
  selectInPlanItems,
  selectLocked,
  usePlanStore,
} from "../../store/planStore";
import { objectiveTotals } from "../../utils/capacity";
import { UNCATEGORIZED } from "../../types";
import Segment from "./Segment";

export default function CapacityBar() {
  const plan = usePlanStore((s) => s.plan);
  const presentationMode = usePlanStore((s) => s.presentationMode);
  const locked = usePlanStore(selectLocked);
  const committed = usePlanStore(selectCommittedTotals);
  const inPlanItems = usePlanStore(selectInPlanItems);
  const deferredItems = usePlanStore(selectDeferredItems);

  const totals = useMemo(() => objectiveTotals(plan), [plan]);

  const total = plan.totalCapacityPoints;
  const ktloPct = pct(locked.ktlo, total);
  const techPct = pct(locked.techDebt, total);
  const unplPct = pct(locked.unplanned, total);
  const featurePct = pct(locked.featureCapacity, total);

  const overflow = Math.max(0, committed.nominal - locked.featureCapacity);
  const overflowPct = pct(overflow, total);

  const isOverflow = committed.nominal > locked.featureCapacity;
  const isWarning =
    !isOverflow && committed.high > locked.featureCapacity;

  // Inside the feature segment, show stacked color blocks per objective + overflow extension
  const featureBlocks: { id: string; color: string; widthPct: number }[] = [];
  if (locked.featureCapacity > 0) {
    for (const obj of plan.objectives) {
      const t = totals[obj.id];
      if (!t || t.nominal <= 0) continue;
      featureBlocks.push({
        id: obj.id,
        color: obj.color,
        widthPct: (t.nominal / locked.featureCapacity) * 100,
      });
    }
    const uncat = totals[UNCATEGORIZED];
    if (uncat && uncat.nominal > 0) {
      featureBlocks.push({
        id: UNCATEGORIZED,
        color: "#94a3b8",
        widthPct: (uncat.nominal / locked.featureCapacity) * 100,
      });
    }
  }

  const nominalPct =
    (committed.nominal / Math.max(1, locked.featureCapacity)) * 100;
  const highPct = (committed.high / Math.max(1, locked.featureCapacity)) * 100;

  const barHeight = presentationMode ? "h-24" : "h-16";

  return (
    <div className="w-full">
      <div
        className={`relative flex w-full ${barHeight} rounded-lg ring-1 ring-slate-200 dark:ring-slate-700 overflow-hidden text-white`}
      >
        <Segment
          widthPercent={ktloPct}
          className="bg-slate-500 dark:bg-slate-600"
          title="Keep The Lights On: production support, bug fixes, compliance, on-call. This bucket is consumed before any feature work."
          label={
            <span>
              KTLO <span className="opacity-80">{plan.ktloPercent}%</span>
            </span>
          }
        />
        <Segment
          widthPercent={techPct}
          className="bg-slate-400 dark:bg-slate-500"
          title="Tech debt: refactors, infra upgrades, paying down accrued complexity."
          label={
            <span>
              Tech debt{" "}
              <span className="opacity-80">{plan.techDebtPercent}%</span>
            </span>
          }
        />
        <Segment
          widthPercent={unplPct}
          className="bg-slate-300 dark:bg-slate-600 bg-hatching"
          title="Unplanned reserve: held for surprise work and discovery. If you spend it on planned work, you're betting nothing surprising will happen."
          label={
            <span className="text-slate-700 dark:text-slate-100">
              Unplanned{" "}
              <span className="opacity-80">
                {plan.unplannedReservePercent}%
              </span>
            </span>
          }
        />

        {/* Feature segment with two-tone fill (nominal + range) and per-objective colors */}
        <div
          className="relative h-full overflow-hidden bg-slate-100 dark:bg-slate-800"
          style={{ width: `${featurePct}%` }}
          title="Feature capacity. Items in plan consume from this bucket."
        >
          {/* Faded high-range fill */}
          <div
            className={`absolute inset-y-0 left-0 transition-all ${
              isOverflow
                ? "bg-red-200 dark:bg-red-900/40"
                : isWarning
                  ? "bg-amber-200 dark:bg-amber-900/40"
                  : "bg-emerald-100 dark:bg-emerald-900/30"
            }`}
            style={{ width: `${Math.min(100, highPct)}%` }}
            aria-hidden="true"
          />
          {/* Solid nominal fill: stacked per-objective colors */}
          <div
            className="absolute inset-y-0 left-0 flex"
            style={{ width: `${Math.min(100, nominalPct)}%` }}
            aria-hidden="true"
          >
            {featureBlocks.map((b) => (
              <div
                key={b.id}
                style={{
                  width: `${b.widthPct}%`,
                  backgroundColor: b.color,
                  opacity: 0.85,
                }}
                className="h-full"
              />
            ))}
          </div>

          <div className="pointer-events-none absolute inset-0 flex items-center justify-between px-3">
            <span
              className={`text-xs font-semibold uppercase tracking-wider ${
                isOverflow || isWarning
                  ? "text-slate-900"
                  : "text-slate-700 dark:text-slate-100"
              }`}
            >
              Features {Math.round(committed.nominal)} /{" "}
              {Math.round(locked.featureCapacity)} pts
            </span>
            {(isWarning || isOverflow) && (
              <span
                className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                  isOverflow
                    ? "bg-red-600 text-white"
                    : "bg-amber-500 text-white"
                }`}
              >
                {isOverflow ? "Overflow" : "At risk"}
              </span>
            )}
          </div>
        </div>

        {/* Overflow segment, only when nominal exceeds */}
        {isOverflow && (
          <Segment
            widthPercent={overflowPct}
            className="bg-red-600 dark:bg-red-700"
            title={`Overflow: ${Math.round(overflow)} points beyond feature capacity.`}
            label={<span>+{Math.round(overflow)}</span>}
          />
        )}
      </div>

      <div className="mt-2 flex flex-wrap items-baseline gap-x-6 gap-y-1 text-sm text-slate-600 dark:text-slate-300">
        <span>
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            {Math.round(committed.low)}–{Math.round(committed.high)}
          </span>{" "}
          estimated of{" "}
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            {Math.round(locked.featureCapacity)}
          </span>{" "}
          feature pts (nominal {Math.round(committed.nominal)})
        </span>
        <span>
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            {inPlanItems.length}
          </span>{" "}
          in plan
        </span>
        <span>
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            {deferredItems.length}
          </span>{" "}
          deferred
        </span>
      </div>
    </div>
  );
}

function pct(part: number, total: number): number {
  if (total <= 0) return 0;
  return (part / total) * 100;
}
