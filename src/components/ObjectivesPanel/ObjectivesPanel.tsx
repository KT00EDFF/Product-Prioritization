import { Plus, Trash2, X } from "lucide-react";
import { usePlanStore } from "../../store/planStore";

interface Props {
  open: boolean;
  onClose: () => void;
}

export function ObjectivesPanel({ open, onClose }: Props) {
  const plan = usePlanStore((s) => s.activePlan());
  const addObjective = usePlanStore((s) => s.addObjective);
  const editObjective = usePlanStore((s) => s.editObjective);
  const removeObjective = usePlanStore((s) => s.removeObjective);

  if (!open) return null;

  const totalAllocation = plan.objectives.reduce(
    (sum, o) => sum + o.targetAllocationPercent,
    0
  );

  return (
    <div className="fixed inset-0 z-40 flex justify-end" role="dialog" aria-modal="true">
      <button
        aria-label="Close objectives"
        className="flex-1 bg-slate-900/30"
        onClick={onClose}
      />
      <aside className="flex w-[460px] flex-col border-l border-slate-200 bg-white shadow-xl">
        <header className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <h2 className="text-base font-semibold">Objectives</h2>
          <div className="flex items-center gap-1">
            <button
              onClick={() => addObjective()}
              className="inline-flex items-center gap-1 rounded bg-slate-900 px-2 py-1 text-xs font-medium text-white hover:bg-slate-800"
            >
              <Plus size={14} /> Add
            </button>
            <button
              onClick={onClose}
              className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Close"
            >
              <X size={18} />
            </button>
          </div>
        </header>
        <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
          {plan.objectives.length === 0 && (
            <p className="text-sm text-slate-500">
              No objectives yet. Add one to start grouping items by strategic priority.
            </p>
          )}
          {plan.objectives.map((obj) => (
            <div
              key={obj.id}
              className="space-y-2 rounded-lg border border-slate-200 bg-white p-3"
            >
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={obj.color}
                  onChange={(e) =>
                    editObjective(obj.id, { color: e.target.value })
                  }
                  className="h-8 w-8 cursor-pointer rounded border border-slate-200"
                  aria-label="Objective color"
                />
                <input
                  value={obj.name}
                  onChange={(e) =>
                    editObjective(obj.id, { name: e.target.value })
                  }
                  placeholder="Objective name"
                  className="flex-1 rounded border border-slate-300 px-2 py-1 text-sm font-medium"
                />
                <button
                  onClick={() => removeObjective(obj.id)}
                  className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  aria-label={`Remove ${obj.name}`}
                  title="Remove"
                >
                  <Trash2 size={14} />
                </button>
              </div>
              <textarea
                value={obj.description}
                onChange={(e) =>
                  editObjective(obj.id, { description: e.target.value })
                }
                placeholder="Why this objective matters"
                rows={2}
                className="w-full rounded border border-slate-300 px-2 py-1 text-xs"
              />
              <div className="flex items-center gap-2">
                <label className="flex flex-1 items-center gap-2 text-xs text-slate-600">
                  Target allocation
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={obj.targetAllocationPercent}
                    onChange={(e) =>
                      editObjective(obj.id, {
                        targetAllocationPercent: Number(e.target.value),
                      })
                    }
                    className="flex-1"
                  />
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={obj.targetAllocationPercent}
                  onChange={(e) =>
                    editObjective(obj.id, {
                      targetAllocationPercent: Math.min(
                        100,
                        Math.max(0, Number(e.target.value) || 0)
                      ),
                    })
                  }
                  className="w-16 rounded border border-slate-300 px-2 py-1 text-right text-sm tabular-nums"
                />
                <span className="text-xs text-slate-500">%</span>
              </div>
            </div>
          ))}
          {plan.objectives.length > 0 && (
            <div className="rounded border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
              Total target: <span className="font-semibold">{totalAllocation}%</span>
              {totalAllocation !== 100 && (
                <span className="ml-2 text-slate-500">
                  ({totalAllocation > 100 ? "over" : "under"} 100% — that's fine)
                </span>
              )}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
