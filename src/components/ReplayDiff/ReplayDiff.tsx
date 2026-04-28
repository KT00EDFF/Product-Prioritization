import { useMemo } from "react";
import { ArrowLeft, Save, Undo2 } from "lucide-react";
import { usePlanStore } from "../../store/planStore";
import { itemPoints } from "../../utils/sizing";
import {
  objectiveColor,
  objectiveName,
  objectiveTotals,
} from "../../utils/capacity";
import type { Item, Plan } from "../../types";

export default function ReplayDiff() {
  const replaySnapshot = usePlanStore((s) => s.replaySnapshot);
  const plan = usePlanStore((s) => s.plan);
  const exitReplay = usePlanStore((s) => s.exitReplay);

  const diff = useMemo(() => {
    if (!replaySnapshot) return null;
    return computeDiff(replaySnapshot, plan);
  }, [replaySnapshot, plan]);

  if (!replaySnapshot || !diff) return null;

  return (
    <aside className="rounded-xl border border-purple-300 dark:border-purple-700 bg-purple-50 dark:bg-purple-900/30 shadow-sm">
      <header className="flex items-center justify-between px-4 py-2">
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-purple-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
            Replay
          </span>
          <h2 className="text-sm font-semibold text-purple-900 dark:text-purple-200">
            What if?
          </h2>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => exitReplay(false)}
            className="inline-flex items-center gap-1 rounded-md border border-purple-300 dark:border-purple-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs font-medium text-purple-800 dark:text-purple-200 hover:bg-purple-100 dark:hover:bg-slate-800"
          >
            <Undo2 size={12} /> Discard
          </button>
          <button
            type="button"
            onClick={() => exitReplay(true)}
            className="inline-flex items-center gap-1 rounded-md bg-purple-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-purple-700"
          >
            <Save size={12} /> Save changes
          </button>
        </div>
      </header>

      <div className="grid gap-3 px-4 pb-3 md:grid-cols-3">
        <DiffSection title="Added to plan" items={diff.added} plan={plan} />
        <DiffSection
          title="Removed from plan"
          items={diff.removed}
          plan={plan}
          tone="removed"
        />
        <ObjectiveShifts shifts={diff.objectiveShifts} plan={plan} />
      </div>

      {diff.added.length === 0 &&
        diff.removed.length === 0 &&
        diff.objectiveShifts.length === 0 && (
          <p className="px-4 pb-3 text-xs text-purple-700 dark:text-purple-300">
            No changes yet. Drag items to see the diff.{" "}
            <button
              type="button"
              onClick={() => exitReplay(false)}
              className="inline-flex items-center gap-1 underline"
            >
              <ArrowLeft size={12} /> Exit
            </button>
          </p>
        )}
    </aside>
  );
}

function DiffSection({
  title,
  items,
  plan,
  tone = "added",
}: {
  title: string;
  items: Item[];
  plan: Plan;
  tone?: "added" | "removed";
}) {
  return (
    <div>
      <h3 className="text-xs font-semibold uppercase tracking-wider text-purple-800 dark:text-purple-300">
        {title} ({items.length})
      </h3>
      <ul className="mt-1 space-y-1 text-xs">
        {items.length === 0 && (
          <li className="text-purple-500 dark:text-purple-400">—</li>
        )}
        {items.map((it) => (
          <li
            key={it.id}
            className={`flex items-center gap-2 rounded px-2 py-1 ${
              tone === "added"
                ? "bg-emerald-100/60 dark:bg-emerald-900/30"
                : "bg-red-100/60 dark:bg-red-900/30"
            }`}
          >
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{
                backgroundColor: objectiveColor(plan, it.objectiveId),
              }}
            />
            <span className="truncate text-slate-800 dark:text-slate-100">
              {it.title}
            </span>
            <span className="ml-auto shrink-0 tabular-nums text-slate-500">
              {itemPoints(it, plan)} pt
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

interface ObjectiveShift {
  objectiveId: string;
  before: number;
  after: number;
}

function ObjectiveShifts({
  shifts,
  plan,
}: {
  shifts: ObjectiveShift[];
  plan: Plan;
}) {
  return (
    <div>
      <h3 className="text-xs font-semibold uppercase tracking-wider text-purple-800 dark:text-purple-300">
        Allocation shifts
      </h3>
      <ul className="mt-1 space-y-1 text-xs">
        {shifts.length === 0 && (
          <li className="text-purple-500 dark:text-purple-400">—</li>
        )}
        {shifts.map((s) => {
          const delta = s.after - s.before;
          return (
            <li
              key={s.objectiveId}
              className="flex items-center gap-2 rounded bg-white/60 dark:bg-slate-800/60 px-2 py-1"
            >
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{
                  backgroundColor: objectiveColor(
                    plan,
                    s.objectiveId === "__uncategorized__" ? null : s.objectiveId,
                  ),
                }}
              />
              <span className="truncate text-slate-800 dark:text-slate-100">
                {s.objectiveId === "__uncategorized__"
                  ? "Uncategorized"
                  : objectiveName(plan, s.objectiveId)}
              </span>
              <span
                className={`ml-auto shrink-0 tabular-nums ${
                  delta > 0
                    ? "text-emerald-700 dark:text-emerald-300"
                    : delta < 0
                      ? "text-red-700 dark:text-red-300"
                      : "text-slate-500"
                }`}
              >
                {s.before.toFixed(0)}% → {s.after.toFixed(0)}%
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function computeDiff(before: Plan, after: Plan) {
  const planBucketBefore = before.buckets.find((b) => b.type === "plan")?.id;
  const planBucketAfter = after.buckets.find((b) => b.type === "plan")?.id;
  const beforePlanIds = new Set(
    before.items
      .filter((i) => i.bucketId === planBucketBefore)
      .map((i) => i.id),
  );
  const afterPlanIds = new Set(
    after.items.filter((i) => i.bucketId === planBucketAfter).map((i) => i.id),
  );

  const added = after.items.filter(
    (i) => i.bucketId === planBucketAfter && !beforePlanIds.has(i.id),
  );
  const removed = before.items.filter(
    (i) => i.bucketId === planBucketBefore && !afterPlanIds.has(i.id),
  );

  const beforeTotals = objectiveTotals(before);
  const afterTotals = objectiveTotals(after);
  const allKeys = new Set([
    ...Object.keys(beforeTotals),
    ...Object.keys(afterTotals),
  ]);
  const objectiveShifts: ObjectiveShift[] = [];
  for (const k of allKeys) {
    const b = beforeTotals[k]?.percentOfFeature ?? 0;
    const a = afterTotals[k]?.percentOfFeature ?? 0;
    if (Math.abs(a - b) > 0.5) {
      objectiveShifts.push({ objectiveId: k, before: b, after: a });
    }
  }

  return { added, removed, objectiveShifts };
}
