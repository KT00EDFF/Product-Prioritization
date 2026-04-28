import { useMemo } from "react";
import { X } from "lucide-react";
import {
  usePlanStore,
} from "../../store/planStore";
import {
  itemPoints,
} from "../../utils/sizing";
import {
  lockedPoints,
  objectiveColor,
  objectiveName,
  objectiveTotals,
} from "../../utils/capacity";

export default function OverflowModal() {
  const overflow = usePlanStore((s) => s.ui.overflowModal);
  const plan = usePlanStore((s) => s.plan);
  const setOverflowSelection = usePlanStore((s) => s.setOverflowSelection);
  const confirmOverflow = usePlanStore((s) => s.confirmOverflow);
  const cancelOverflow = usePlanStore((s) => s.cancelOverflow);

  const summary = useMemo(() => {
    if (!overflow) return null;
    const incomingPts = itemPoints(overflow.pendingItem, plan);
    const incomingObj = overflow.pendingItem.objectiveId;
    const { featureCapacity } = lockedPoints(plan);
    const totals = objectiveTotals(plan);

    const deltas: Record<string, number> = {};
    deltas[incomingObj ?? "__uncategorized__"] =
      (deltas[incomingObj ?? "__uncategorized__"] ?? 0) + incomingPts;

    let removed = 0;
    for (const c of overflow.candidates) {
      if (!overflow.selectedIds.includes(c.id)) continue;
      const k = c.objectiveId ?? "__uncategorized__";
      removed += itemPoints(c, plan);
      deltas[k] = (deltas[k] ?? 0) - itemPoints(c, plan);
    }

    const freedEnough = removed >= overflow.pointsNeeded;

    // Per-objective new percentage projection
    const projection = Object.entries(deltas).map(([k, delta]) => {
      const t = totals[k];
      const baseNominal = t?.nominal ?? 0;
      const newNominal = baseNominal + delta;
      const newPct =
        featureCapacity > 0 ? (newNominal / featureCapacity) * 100 : 0;
      return {
        objectiveId: k,
        delta,
        newNominal,
        newPct,
        targetPercent: t?.targetPercent ?? 0,
      };
    });

    return { incomingPts, freedEnough, removed, projection };
  }, [overflow, plan]);

  if (!overflow || !summary) return null;

  const toggle = (id: string) => {
    const next = overflow.selectedIds.includes(id)
      ? overflow.selectedIds.filter((x) => x !== id)
      : [...overflow.selectedIds, id];
    setOverflowSelection(next);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 px-4 py-6 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="overflow-title"
    >
      <div className="relative w-full max-w-2xl overflow-hidden rounded-xl bg-white dark:bg-slate-900 shadow-2xl">
        <header className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-700 px-6 py-4">
          <div>
            <h2
              id="overflow-title"
              className="text-lg font-semibold text-slate-900 dark:text-slate-100"
            >
              This doesn't fit. What gives?
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Adding{" "}
              <span className="font-semibold">
                "{overflow.pendingItem.title}"
              </span>{" "}
              ({overflow.pendingItem.size}, {summary.incomingPts}pts, ladders to{" "}
              <span
                className="font-medium"
                style={{ color: objectiveColor(plan, overflow.pendingItem.objectiveId) }}
              >
                {objectiveName(plan, overflow.pendingItem.objectiveId)}
              </span>
              ) needs {Math.ceil(overflow.pointsNeeded)} more points than feature
              capacity allows.
            </p>
          </div>
          <button
            type="button"
            onClick={cancelOverflow}
            className="rounded p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Cancel"
          >
            <X size={18} />
          </button>
        </header>

        <div className="max-h-[55vh] overflow-y-auto px-6 py-4">
          <p className="mb-3 text-sm font-medium text-slate-700 dark:text-slate-200">
            Defer these items to make room (sorted lowest priority first):
          </p>
          <ul className="space-y-2">
            {overflow.candidates.map((c) => {
              const checked = overflow.selectedIds.includes(c.id);
              const pts = itemPoints(c, plan);
              return (
                <li
                  key={c.id}
                  className={`flex items-center gap-3 rounded-md border px-3 py-2 ${
                    checked
                      ? "border-red-400 bg-red-50 dark:border-red-700 dark:bg-red-900/20"
                      : "border-slate-200 dark:border-slate-700"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggle(c.id)}
                    aria-label={`Defer ${c.title}`}
                    className="h-4 w-4 accent-red-600"
                  />
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{
                      backgroundColor: objectiveColor(plan, c.objectiveId),
                    }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                      {c.title}
                    </div>
                    <div className="text-xs text-slate-500">
                      {c.size}, {pts}pts, {objectiveName(plan, c.objectiveId)}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          {!summary.freedEnough && (
            <div className="mt-3 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-amber-700 dark:bg-amber-900/30 dark:text-amber-200">
              Selection frees {Math.round(summary.removed)} pts; you need{" "}
              {Math.ceil(overflow.pointsNeeded)}. Pick at least one more.
            </div>
          )}

          <div className="mt-5 rounded-lg bg-slate-50 dark:bg-slate-800 p-4">
            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              Net effect on objectives
            </h3>
            <ul className="mt-2 space-y-1 text-sm">
              {summary.projection.map((p) => (
                <li
                  key={p.objectiveId}
                  className="flex items-center justify-between gap-3"
                >
                  <span className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{
                        backgroundColor: objectiveColor(plan, p.objectiveId === "__uncategorized__" ? null : p.objectiveId),
                      }}
                    />
                    <span className="text-slate-800 dark:text-slate-100">
                      {p.objectiveId === "__uncategorized__"
                        ? "Uncategorized"
                        : objectiveName(plan, p.objectiveId)}
                    </span>
                  </span>
                  <span className="tabular-nums text-slate-600 dark:text-slate-300">
                    {p.delta >= 0 ? "+" : ""}
                    {Math.round(p.delta)} pts → {p.newPct.toFixed(0)}% allocation
                    {p.targetPercent > 0 && (
                      <span className="text-slate-400">
                        {" "}
                        (target {p.targetPercent.toFixed(0)}%)
                      </span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <footer className="flex items-center justify-end gap-2 border-t border-slate-200 dark:border-slate-700 px-6 py-3">
          <button
            type="button"
            onClick={cancelOverflow}
            className="rounded-md px-3 py-1.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Cancel add
          </button>
          <button
            type="button"
            onClick={confirmOverflow}
            disabled={!summary.freedEnough}
            className="rounded-md bg-red-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Defer {overflow.selectedIds.length} & add new item
          </button>
        </footer>
      </div>
    </div>
  );
}
