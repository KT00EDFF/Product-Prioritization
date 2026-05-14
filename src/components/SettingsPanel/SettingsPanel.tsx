import { X } from "lucide-react";
import { usePlanStore } from "../../store/planStore";
import { capacitySegments } from "../../utils/capacity";
import { SIZE_ORDER, type TShirtSize } from "../../types";

interface Props {
  open: boolean;
  onClose: () => void;
}

export function SettingsPanel({ open, onClose }: Props) {
  const plan = usePlanStore((s) => s.activePlan());
  const editSettings = usePlanStore((s) => s.editSettings);
  const editSize = usePlanStore((s) => s.editSize);
  const renameBucket = usePlanStore((s) => s.renameBucket);

  const seg = capacitySegments(plan);
  const reservePct =
    plan.ktloPercent + plan.techDebtPercent + plan.unplannedReservePercent;
  const featurePct = Math.max(0, 100 - reservePct);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40 flex justify-end" role="dialog" aria-modal="true">
      <button
        aria-label="Close settings"
        className="flex-1 bg-slate-900/30"
        onClick={onClose}
      />
      <aside className="flex w-[420px] flex-col border-l border-slate-200 bg-white shadow-xl">
        <header className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <h2 className="text-base font-semibold">Capacity settings</h2>
          <button
            onClick={onClose}
            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </header>
        <div className="flex-1 space-y-6 overflow-y-auto px-4 py-4">
          <section>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Horizon
            </h3>
            <div className="mt-2 flex gap-2">
              {(["quarter", "year"] as const).map((h) => (
                <button
                  key={h}
                  onClick={() => editSettings({ /* horizon would go here if mutable */ })}
                  className={`rounded px-3 py-1 text-sm capitalize ${
                    plan.horizon === h
                      ? "bg-slate-900 text-white"
                      : "border border-slate-300 bg-white text-slate-700"
                  }`}
                  disabled
                  title="Horizon switching is read-only in v1"
                >
                  {h}
                </button>
              ))}
            </div>
          </section>

          <section>
            <label className="block">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Total capacity (points)
              </span>
              <input
                type="number"
                min={1}
                value={plan.totalCapacityPoints}
                onChange={(e) =>
                  editSettings({
                    totalCapacityPoints: Math.max(1, Number(e.target.value) || 1),
                  })
                }
                className="mt-1 w-full rounded border border-slate-300 px-2 py-1 text-sm"
              />
            </label>
          </section>

          <section>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Reserves
            </h3>
            <ReserveSlider
              label="KTLO"
              value={plan.ktloPercent}
              points={seg.ktloPoints}
              onChange={(v) => editSettings({ ktloPercent: v })}
            />
            <ReserveSlider
              label="Tech debt"
              value={plan.techDebtPercent}
              points={seg.techDebtPoints}
              onChange={(v) => editSettings({ techDebtPercent: v })}
            />
            <ReserveSlider
              label="Unplanned reserve"
              value={plan.unplannedReservePercent}
              points={seg.unplannedPoints}
              onChange={(v) => editSettings({ unplannedReservePercent: v })}
            />
            <div className="mt-3 flex items-center justify-between rounded border border-slate-200 bg-slate-50 px-3 py-2 text-sm">
              <span className="font-medium text-slate-700">Feature capacity</span>
              <span className="tabular-nums text-slate-900">
                {featurePct.toFixed(0)}% · {seg.featurePoints.toFixed(0)} pts
              </span>
            </div>
            {reservePct > 100 && (
              <p className="mt-2 text-xs text-rose-700">
                Reserves total {reservePct}%. Feature capacity is clamped at 0.
              </p>
            )}
          </section>

          <section>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              T-shirt sizing
            </h3>
            <div className="mt-2 grid grid-cols-5 gap-2">
              {SIZE_ORDER.map((size: TShirtSize) => (
                <label key={size} className="flex flex-col">
                  <span className="text-xs font-medium text-slate-600">{size}</span>
                  <input
                    type="number"
                    min={0}
                    value={plan.sizeToPoints[size]}
                    onChange={(e) =>
                      editSize(size, Math.max(0, Number(e.target.value) || 0))
                    }
                    className="rounded border border-slate-300 px-1.5 py-1 text-sm"
                  />
                </label>
              ))}
            </div>
            <label className="mt-3 block">
              <span className="text-xs font-medium text-slate-600">
                Range multiplier
              </span>
              <input
                type="number"
                step="0.1"
                min={1}
                max={3}
                value={plan.sizeRangeMultiplier}
                onChange={(e) =>
                  editSettings({
                    sizeRangeMultiplier: Math.max(1, Number(e.target.value) || 1),
                  })
                }
                className="mt-1 w-full rounded border border-slate-300 px-2 py-1 text-sm"
              />
              <p className="mt-1 text-xs text-slate-500">
                A multiplier of 1.5 means an 8pt item displays as 5.3–12.
              </p>
            </label>
          </section>

          <section>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Bucket names
            </h3>
            <div className="mt-2 space-y-2">
              {plan.buckets
                .slice()
                .sort((a, b) => a.order - b.order)
                .map((bucket) => (
                  <label key={bucket.id} className="flex items-center gap-2 text-sm">
                    <span className="w-20 text-xs uppercase tracking-wide text-slate-500">
                      {bucket.type}
                    </span>
                    <input
                      value={bucket.name}
                      onChange={(e) => renameBucket(bucket.id, e.target.value)}
                      className="flex-1 rounded border border-slate-300 px-2 py-1"
                    />
                  </label>
                ))}
            </div>
          </section>
        </div>
      </aside>
    </div>
  );
}

function ReserveSlider({
  label,
  value,
  points,
  onChange,
}: {
  label: string;
  value: number;
  points: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="mt-3">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-slate-700">{label}</span>
        <span className="tabular-nums text-slate-500">
          {value}% · {points.toFixed(0)} pts
        </span>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-1 w-full"
      />
    </div>
  );
}
