import { X } from "lucide-react";
import { usePlanStore } from "../../store/planStore";
import { lockedPoints } from "../../utils/capacity";
import type { Size } from "../../types";
import { SIZE_ORDER } from "../../utils/sizing";

export default function SettingsPanel() {
  const open = usePlanStore((s) => s.ui.settingsOpen);
  const close = usePlanStore((s) => s.closeSettings);
  const plan = usePlanStore((s) => s.plan);
  const updatePlanSettings = usePlanStore((s) => s.updatePlanSettings);
  const renamePlan = usePlanStore((s) => s.renamePlan);

  if (!open) return null;
  const locked = lockedPoints(plan);
  const featurePct =
    plan.totalCapacityPoints > 0
      ? (locked.featureCapacity / plan.totalCapacityPoints) * 100
      : 0;

  return (
    <div className="fixed inset-0 z-40 flex animate-fade-in">
      <button
        type="button"
        aria-label="Close settings"
        className="flex-1 bg-slate-900/40"
        onClick={close}
      />
      <aside className="flex h-full w-full max-w-md flex-col overflow-y-auto border-l border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl">
        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 px-5 py-3 backdrop-blur">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Capacity settings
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

        <div className="flex flex-col gap-5 p-5">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
              Plan name
            </label>
            <input
              value={plan.name}
              onChange={(e) => renamePlan(e.target.value)}
              className="mt-1 w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-slate-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
              Horizon
            </label>
            <div className="mt-1 inline-flex overflow-hidden rounded-md border border-slate-200 dark:border-slate-700">
              {(["quarter", "year"] as const).map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => updatePlanSettings({ horizon: h })}
                  className={`px-3 py-1.5 text-sm capitalize ${
                    plan.horizon === h
                      ? "bg-slate-800 text-white dark:bg-slate-100 dark:text-slate-900"
                      : "bg-white text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  }`}
                >
                  {h}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
              Total capacity (points)
            </label>
            <input
              type="number"
              min={0}
              value={plan.totalCapacityPoints}
              onChange={(e) =>
                updatePlanSettings({
                  totalCapacityPoints: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="mt-1 w-32 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-slate-400 focus:outline-none"
            />
          </div>

          <PercentSlider
            label="KTLO"
            value={plan.ktloPercent}
            onChange={(v) => updatePlanSettings({ ktloPercent: v })}
            color="bg-slate-500"
          />
          <PercentSlider
            label="Tech debt"
            value={plan.techDebtPercent}
            onChange={(v) => updatePlanSettings({ techDebtPercent: v })}
            color="bg-slate-400"
          />
          <PercentSlider
            label="Unplanned reserve"
            value={plan.unplannedReservePercent}
            onChange={(v) => updatePlanSettings({ unplannedReservePercent: v })}
            color="bg-slate-300"
          />
          <div className="rounded-md bg-emerald-50 dark:bg-emerald-900/30 px-3 py-2 text-sm">
            <span className="font-semibold text-emerald-800 dark:text-emerald-200">
              Feature capacity (derived):{" "}
              {Math.round(locked.featureCapacity)} pts ({featurePct.toFixed(0)}%)
            </span>
          </div>

          <div>
            <h3 className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
              T-shirt sizes → points
            </h3>
            <div className="grid grid-cols-5 gap-2">
              {SIZE_ORDER.map((s) => (
                <label key={s} className="flex flex-col items-center gap-1">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    {s}
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={plan.sizePoints[s]}
                    onChange={(e) =>
                      updatePlanSettings({
                        sizePoints: {
                          ...plan.sizePoints,
                          [s]: Math.max(0, Number(e.target.value) || 0),
                        } as Record<Size, number>,
                      })
                    }
                    className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1 text-center text-sm text-slate-900 dark:text-slate-100 focus:border-slate-400 focus:outline-none"
                  />
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
              Size range multiplier
            </label>
            <input
              type="number"
              min={1}
              step={0.1}
              value={plan.sizeRangeMultiplier}
              onChange={(e) =>
                updatePlanSettings({
                  sizeRangeMultiplier: Math.max(
                    1,
                    Number(e.target.value) || 1,
                  ),
                })
              }
              className="mt-1 w-32 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-slate-400 focus:outline-none"
            />
            <p className="mt-1 text-xs text-slate-500">
              Display range = nominal/multiplier to nominal×multiplier.
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}

function PercentSlider({
  label,
  value,
  onChange,
  color,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  color: string;
}) {
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between">
        <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
          {label}
        </label>
        <span className="text-sm tabular-nums text-slate-500">{value}%</span>
      </div>
      <div className="flex items-center gap-3">
        <input
          type="range"
          min={0}
          max={100}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="flex-1 accent-slate-700"
        />
        <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
          <div
            className={`h-full ${color}`}
            style={{ width: `${value}%` }}
          />
        </div>
      </div>
    </div>
  );
}
