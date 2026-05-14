import { useMemo } from "react";
import { Save, Trash2 } from "lucide-react";
import { usePlanStore } from "../../store/planStore";
import { objectiveById } from "../../utils/capacity";
import { pointsFor } from "../../utils/sizing";
import type { Item, Plan } from "../../types";

export function ReplayBar() {
  const live = usePlanStore((s) => s.livePlan);
  const draft = usePlanStore((s) => s.replayDraft);
  const saveReplay = usePlanStore((s) => s.saveReplay);
  const discardReplay = usePlanStore((s) => s.discardReplay);

  const diff = useMemo(() => (draft ? computeDiff(live, draft) : null), [live, draft]);

  if (!draft || !diff) return null;

  return (
    <div className="border-y border-amber-200 bg-amber-50 px-4 py-2 text-sm">
      <div className="flex items-start gap-4">
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-amber-200 px-2 py-0.5 text-[10px] font-semibold uppercase text-amber-900">
              Replay
            </span>
            <p className="text-xs text-amber-900">
              What if… changes here don't touch the saved plan until you click Save.
            </p>
          </div>
          <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-xs text-slate-700">
            <DiffCount label="Added to plan" count={diff.added.length} tone="emerald" />
            <DiffCount
              label="Removed from plan"
              count={diff.removed.length}
              tone="rose"
            />
            <DiffCount
              label="Reassigned"
              count={diff.reassigned.length}
              tone="sky"
            />
          </div>
          {diff.objectiveDeltas.length > 0 && (
            <div className="mt-1.5 flex flex-wrap gap-2 text-xs">
              {diff.objectiveDeltas.map((d) => {
                const obj = objectiveById(draft, d.objectiveId);
                const name = obj?.name ?? "Uncategorized";
                const color = obj?.color ?? "#94a3b8";
                const positive = d.delta > 0;
                return (
                  <span
                    key={d.objectiveId ?? "uncat"}
                    className={`rounded px-1.5 py-0.5 font-medium ${
                      positive
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-rose-100 text-rose-800"
                    }`}
                  >
                    <span style={{ color }}>{name}</span>{" "}
                    <span className="tabular-nums">
                      {positive ? "+" : ""}
                      {d.delta}
                    </span>
                  </span>
                );
              })}
            </div>
          )}
        </div>
        <div className="flex shrink-0 gap-2">
          <button
            onClick={discardReplay}
            className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Trash2 size={14} /> Discard
          </button>
          <button
            onClick={saveReplay}
            className="inline-flex items-center gap-1 rounded bg-amber-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-700"
          >
            <Save size={14} /> Save changes
          </button>
        </div>
      </div>
    </div>
  );
}

interface Diff {
  added: Item[];
  removed: Item[];
  reassigned: { item: Item; fromObjective: string | null; toObjective: string | null }[];
  objectiveDeltas: { objectiveId: string | null; delta: number }[];
}

function committedByObjective(plan: Plan): Map<string | null, number> {
  const m = new Map<string | null, number>();
  for (const i of plan.items) {
    if (i.bucketId !== "plan") continue;
    const prev = m.get(i.objectiveId) ?? 0;
    m.set(i.objectiveId, prev + pointsFor(i.size, plan));
  }
  return m;
}

function computeDiff(live: Plan, draft: Plan): Diff {
  const liveById = new Map(live.items.map((i) => [i.id, i]));
  const draftById = new Map(draft.items.map((i) => [i.id, i]));
  const added: Item[] = [];
  const removed: Item[] = [];
  const reassigned: Diff["reassigned"] = [];

  for (const [id, draftItem] of draftById) {
    const liveItem = liveById.get(id);
    const inDraftPlan = draftItem.bucketId === "plan";
    const inLivePlan = liveItem?.bucketId === "plan";
    if (!liveItem) {
      if (inDraftPlan) added.push(draftItem);
      continue;
    }
    if (inDraftPlan && !inLivePlan) added.push(draftItem);
    else if (!inDraftPlan && inLivePlan) removed.push(liveItem);
    else if (
      inDraftPlan &&
      inLivePlan &&
      liveItem.objectiveId !== draftItem.objectiveId
    ) {
      reassigned.push({
        item: draftItem,
        fromObjective: liveItem.objectiveId,
        toObjective: draftItem.objectiveId,
      });
    }
  }
  for (const [id, liveItem] of liveById) {
    if (!draftById.has(id) && liveItem.bucketId === "plan") removed.push(liveItem);
  }

  const liveAlloc = committedByObjective(live);
  const draftAlloc = committedByObjective(draft);
  const ids = new Set<string | null>([...liveAlloc.keys(), ...draftAlloc.keys()]);
  const objectiveDeltas: Diff["objectiveDeltas"] = [];
  for (const id of ids) {
    const delta = (draftAlloc.get(id) ?? 0) - (liveAlloc.get(id) ?? 0);
    if (delta !== 0) objectiveDeltas.push({ objectiveId: id, delta });
  }

  return { added, removed, reassigned, objectiveDeltas };
}

function DiffCount({
  label,
  count,
  tone,
}: {
  label: string;
  count: number;
  tone: "emerald" | "rose" | "sky";
}) {
  const cls =
    tone === "emerald"
      ? "text-emerald-700"
      : tone === "rose"
        ? "text-rose-700"
        : "text-sky-700";
  return (
    <div>
      <span className={`font-semibold tabular-nums ${cls}`}>{count}</span>{" "}
      <span className="text-slate-600">{label}</span>
    </div>
  );
}
