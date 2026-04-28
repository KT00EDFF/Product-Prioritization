import { useState } from "react";
import { Plus, Trash2, X } from "lucide-react";
import { usePlanStore } from "../../store/planStore";

const PALETTE = [
  "#10b981",
  "#3b82f6",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#ec4899",
  "#0ea5e9",
  "#84cc16",
];

export default function ObjectivesPanel() {
  const open = usePlanStore((s) => s.ui.objectivesOpen);
  const close = usePlanStore((s) => s.closeObjectives);
  const objectives = usePlanStore((s) => s.plan.objectives);
  const addObjective = usePlanStore((s) => s.addObjective);
  const updateObjective = usePlanStore((s) => s.updateObjective);
  const removeObjective = usePlanStore((s) => s.removeObjective);

  const [newName, setNewName] = useState("");

  if (!open) return null;
  const totalTarget = objectives.reduce(
    (s, o) => s + o.targetAllocationPercent,
    0,
  );
  const targetGap = 100 - totalTarget;

  return (
    <div className="fixed inset-0 z-40 flex animate-fade-in">
      <button
        type="button"
        aria-label="Close objectives"
        className="flex-1 bg-slate-900/40"
        onClick={close}
      />
      <aside className="flex h-full w-full max-w-lg flex-col overflow-y-auto border-l border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl">
        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 px-5 py-3 backdrop-blur">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Objectives
          </h2>
          <button
            type="button"
            onClick={close}
            className="rounded p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </header>

        <div className="flex flex-col gap-3 p-5">
          <div
            className={`rounded-md border px-3 py-2 text-sm ${
              Math.abs(targetGap) < 0.5
                ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-900/20 dark:text-emerald-200"
                : "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-200"
            }`}
          >
            Targets sum to {totalTarget.toFixed(0)}%.
            {targetGap > 0 &&
              ` ${targetGap.toFixed(0)}% of feature capacity is uncategorized in the strategy.`}
            {targetGap < 0 &&
              ` Targets exceed 100% by ${(-targetGap).toFixed(0)}%.`}
          </div>

          {objectives.map((o) => (
            <div
              key={o.id}
              className="rounded-md border border-slate-200 dark:border-slate-700 p-3"
            >
              <div className="flex items-start gap-2">
                <input
                  type="color"
                  value={o.color}
                  onChange={(e) =>
                    updateObjective(o.id, { color: e.target.value })
                  }
                  className="h-9 w-9 cursor-pointer rounded border border-slate-200 dark:border-slate-700"
                  aria-label={`${o.name} color`}
                />
                <input
                  value={o.name}
                  onChange={(e) =>
                    updateObjective(o.id, { name: e.target.value })
                  }
                  className="flex-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1.5 text-sm font-medium text-slate-900 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (
                      confirm(
                        `Delete "${o.name}"? Items will become uncategorized.`,
                      )
                    ) {
                      removeObjective(o.id);
                    }
                  }}
                  className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/30"
                  aria-label="Delete objective"
                >
                  <Trash2 size={16} />
                </button>
              </div>
              <textarea
                value={o.description}
                onChange={(e) =>
                  updateObjective(o.id, { description: e.target.value })
                }
                placeholder="Description"
                rows={2}
                className="mt-2 w-full resize-none rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100"
              />
              <div className="mt-2 flex items-center gap-3">
                <label className="text-sm text-slate-700 dark:text-slate-200">
                  Target allocation
                </label>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={o.targetAllocationPercent}
                  onChange={(e) =>
                    updateObjective(o.id, {
                      targetAllocationPercent: Number(e.target.value),
                    })
                  }
                  className="flex-1 accent-slate-700"
                />
                <span className="w-12 text-right text-sm tabular-nums text-slate-600 dark:text-slate-300">
                  {o.targetAllocationPercent}%
                </span>
              </div>
            </div>
          ))}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const name = newName.trim();
              if (!name) return;
              addObjective({
                name,
                description: "",
                color: PALETTE[objectives.length % PALETTE.length],
                targetAllocationPercent: 10,
              });
              setNewName("");
            }}
            className="mt-2 flex gap-2"
          >
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="New objective..."
              className="flex-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-md bg-slate-800 dark:bg-slate-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-700 dark:hover:bg-slate-600"
            >
              <Plus size={14} /> Add
            </button>
          </form>
        </div>
      </aside>
    </div>
  );
}
