import { Trash2, X } from "lucide-react";
import { usePlanStore } from "../store/planStore";
import { itemPoints, rangeFor } from "../utils/sizing";
import { objectiveColor, objectiveName } from "../utils/capacity";
import { UNCATEGORIZED } from "../types";

export default function ItemDetailDrawer() {
  const expandedId = usePlanStore((s) => s.ui.expandedItemId);
  const close = usePlanStore((s) => s.setExpandedItem);
  const plan = usePlanStore((s) => s.plan);
  const updateItem = usePlanStore((s) => s.updateItem);
  const removeItem = usePlanStore((s) => s.removeItem);

  if (!expandedId) return null;
  const item = plan.items.find((i) => i.id === expandedId);
  if (!item) return null;

  const points = itemPoints(item, plan);
  const range = rangeFor(points, plan.sizeRangeMultiplier);
  const bucket = plan.buckets.find((b) => b.id === item.bucketId);

  return (
    <div className="fixed inset-0 z-40 flex animate-fade-in">
      <button
        type="button"
        aria-label="Close item details"
        className="flex-1 bg-slate-900/40"
        onClick={() => close(null)}
      />
      <aside className="flex h-full w-full max-w-md flex-col overflow-y-auto border-l border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl">
        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 px-5 py-3 backdrop-blur">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Item details
          </h2>
          <button
            type="button"
            onClick={() => close(null)}
            className="rounded p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </header>

        <div className="flex flex-col gap-4 p-5">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
              Title
            </label>
            <input
              value={item.title}
              onChange={(e) => updateItem(item.id, { title: e.target.value })}
              className="mt-1 w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-medium text-slate-900 dark:text-slate-100 focus:border-slate-400 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <span className="text-slate-500">Bucket</span>
              <div className="font-medium text-slate-800 dark:text-slate-100">
                {bucket?.name ?? "—"}
              </div>
            </div>
            <div>
              <span className="text-slate-500">Size</span>
              <div className="font-medium text-slate-800 dark:text-slate-100">
                {item.size} ({points} pt; range {range.low}–{range.high})
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
              Objective
            </label>
            <select
              value={item.objectiveId ?? UNCATEGORIZED}
              onChange={(e) =>
                updateItem(item.id, {
                  objectiveId:
                    e.target.value === UNCATEGORIZED ? null : e.target.value,
                })
              }
              className="mt-1 w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value={UNCATEGORIZED}>Uncategorized</option>
              {plan.objectives.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
            <p
              className="mt-1 text-xs"
              style={{ color: objectiveColor(plan, item.objectiveId) }}
            >
              {objectiveName(plan, item.objectiveId)}
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
              Description
            </label>
            <textarea
              value={item.description}
              onChange={(e) =>
                updateItem(item.id, { description: e.target.value })
              }
              rows={4}
              className="mt-1 w-full resize-y rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
              Notes
            </label>
            <textarea
              value={item.notes}
              onChange={(e) => updateItem(item.id, { notes: e.target.value })}
              rows={3}
              className="mt-1 w-full resize-y rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
            <p className="mt-1 text-xs text-slate-500">
              For deferred items, the deferral history appears here.
            </p>
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={() => {
                if (confirm(`Delete "${item.title}"?`)) {
                  removeItem(item.id);
                  close(null);
                }
              }}
              className="inline-flex items-center gap-1 rounded-md border border-red-200 px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50 dark:border-red-800 dark:hover:bg-red-900/30"
            >
              <Trash2 size={14} /> Delete item
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
