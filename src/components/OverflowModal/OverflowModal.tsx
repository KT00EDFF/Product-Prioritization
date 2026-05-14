import { useEffect, useMemo, useState } from "react";
import { X } from "lucide-react";
import { usePlanStore } from "../../store/planStore";
import { laneAllocations, objectiveById, capacitySegments } from "../../utils/capacity";
import { pointsFor } from "../../utils/sizing";

export function OverflowModal() {
  const pending = usePlanStore((s) => s.pendingOverflow);
  const plan = usePlanStore((s) => s.activePlan());
  const cancel = usePlanStore((s) => s.cancelOverflow);
  const confirm = usePlanStore((s) => s.confirmOverflow);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (pending) {
      setSelected(new Set(pending.candidates.map((c) => c.id)));
    } else {
      setSelected(new Set());
    }
  }, [pending]);

  const allCommitted = useMemo(
    () => plan.items.filter((i) => i.bucketId === "plan"),
    [plan]
  );

  if (!pending) return null;

  const lanes = laneAllocations(plan);
  const laneByObj = new Map(lanes.map((l) => [l.objectiveId, l]));
  const incoming = pending.incoming;
  const incomingPoints = pointsFor(incoming.size, plan);
  const incomingObjective = objectiveById(plan, incoming.objectiveId);
  const { featurePoints } = capacitySegments(plan);

  const toggle = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelected(next);
  };

  const freed = allCommitted
    .filter((i) => selected.has(i.id))
    .reduce((sum, i) => sum + pointsFor(i.size, plan), 0);

  const enough = freed >= pending.neededPoints;

  // Net effect per objective + uncategorized bucket
  const netByObjective = new Map<string | null, number>();
  netByObjective.set(incoming.objectiveId, incomingPoints);
  for (const id of selected) {
    const item = allCommitted.find((i) => i.id === id);
    if (!item) continue;
    const prev = netByObjective.get(item.objectiveId) ?? 0;
    netByObjective.set(item.objectiveId, prev - pointsFor(item.size, plan));
  }

  const sortedCandidates = [...allCommitted].sort((a, b) => {
    // Suggested (in pending.candidates) first
    const aSuggested = pending.candidates.some((c) => c.id === a.id) ? 0 : 1;
    const bSuggested = pending.candidates.some((c) => c.id === b.id) ? 0 : 1;
    if (aSuggested !== bSuggested) return aSuggested - bSuggested;
    return b.position - a.position;
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="overflow-title"
    >
      <div className="w-full max-w-2xl rounded-lg bg-white shadow-xl">
        <header className="flex items-start justify-between border-b border-slate-200 px-5 py-3">
          <div>
            <h2 id="overflow-title" className="text-lg font-semibold text-slate-900">
              This doesn't fit. What gives?
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Adding{" "}
              <span className="font-medium text-slate-900">"{incoming.title}"</span> (
              {incoming.size}, {incomingPoints}pts
              {incomingObjective && (
                <>, ladders to{" "}
                <span style={{ color: incomingObjective.color }}>
                  {incomingObjective.name}
                </span>
                </>
              )}
              ) requires freeing{" "}
              <span className="font-semibold">{pending.neededPoints.toFixed(0)} pts</span>.
            </p>
          </div>
          <button
            onClick={cancel}
            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </header>

        <div className="max-h-[50vh] overflow-y-auto px-5 py-3">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Choose items to defer
          </p>
          <ul className="flex flex-col gap-1.5">
            {sortedCandidates.map((item) => {
              const obj = objectiveById(plan, item.objectiveId);
              const lane = laneByObj.get(item.objectiveId);
              const suggested = pending.candidates.some((c) => c.id === item.id);
              const checked = selected.has(item.id);
              const itemPts = pointsFor(item.size, plan);

              // Project allocation if this item is deferred
              let consequence: string | null = null;
              if (obj && lane && featurePoints > 0) {
                const projectedPoints = lane.actualPoints - itemPts;
                const projectedPct = (projectedPoints / featurePoints) * 100;
                const targetPct = obj.targetAllocationPercent;
                if (projectedPct < targetPct - 5) {
                  consequence = `Leaves ${obj.name} at ${projectedPct.toFixed(0)}% vs ${targetPct}% target`;
                }
              }

              return (
                <li key={item.id}>
                  <label
                    className={`flex cursor-pointer items-start gap-2 rounded-md border px-2.5 py-2 text-sm ${
                      checked
                        ? "border-sky-300 bg-sky-50"
                        : "border-slate-200 bg-white hover:bg-slate-50"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggle(item.id)}
                      className="mt-0.5"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate font-medium text-slate-900">
                          {item.title}
                        </span>
                        {suggested && (
                          <span className="rounded bg-amber-100 px-1 py-0.5 text-[10px] font-medium text-amber-800">
                            suggested
                          </span>
                        )}
                      </span>
                      <span className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                        <span>
                          {item.size} · {itemPts}pts
                        </span>
                        {obj && (
                          <span style={{ color: obj.color }}>{obj.name}</span>
                        )}
                      </span>
                      {consequence && (
                        <span className="mt-1 block text-xs text-amber-700">
                          {consequence}
                        </span>
                      )}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </div>

        <footer className="space-y-3 border-t border-slate-200 px-5 py-3">
          <div className="flex items-center justify-between text-sm">
            <div>
              <span className="text-slate-600">Freeing:</span>{" "}
              <span
                className={`font-semibold ${enough ? "text-emerald-700" : "text-rose-700"}`}
              >
                {freed.toFixed(0)} pts
              </span>
              <span className="text-slate-500">
                {" "}
                / {pending.neededPoints.toFixed(0)} needed
              </span>
            </div>
            <NetEffect plan={plan} netByObjective={netByObjective} />
          </div>
          <div className="flex justify-end gap-2">
            <button
              onClick={cancel}
              className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              onClick={() => confirm([...selected])}
              disabled={!enough}
              className="rounded-md bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Confirm and defer
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}

function NetEffect({
  plan,
  netByObjective,
}: {
  plan: ReturnType<typeof usePlanStore.getState>["livePlan"];
  netByObjective: Map<string | null, number>;
}) {
  const entries = [...netByObjective.entries()].filter(([, v]) => v !== 0);
  if (entries.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-2 text-xs">
      {entries.map(([objId, delta]) => {
        const obj = objectiveById(plan, objId);
        const name = obj?.name ?? "Uncategorized";
        const color = obj?.color ?? "#94a3b8";
        const positive = delta > 0;
        return (
          <span
            key={objId ?? "uncat"}
            className={`rounded px-1.5 py-0.5 font-medium ${
              positive ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
            }`}
          >
            <span style={{ color }}>{name}</span>{" "}
            <span className="tabular-nums">
              {positive ? "+" : ""}
              {delta}
            </span>
          </span>
        );
      })}
    </div>
  );
}
