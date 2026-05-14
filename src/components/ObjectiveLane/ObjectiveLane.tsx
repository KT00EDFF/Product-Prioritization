import { SortableContext, horizontalListSortingStrategy } from "@dnd-kit/sortable";
import type { Item, Objective, Plan } from "../../types";
import { SortableCard } from "../dnd/SortableCard";
import { DroppableZone } from "../dnd/DroppableZone";
import { encodeZone } from "../dnd/zones";
import { LaneAllocationBar } from "./LaneAllocationBar";

interface Props {
  plan: Plan;
  objective: Objective | null;
  items: Item[];
  /** 0..1 */
  actualPercent: number;
  /** 0..1 */
  targetPercent: number;
}

export function ObjectiveLane({
  plan,
  objective,
  items,
  actualPercent,
  targetPercent,
}: Props) {
  const sorted = [...items].sort((a, b) => a.position - b.position);
  const name = objective?.name ?? "Uncategorized";
  const color = objective?.color ?? "#94a3b8";
  const description = objective?.description ?? "Items not yet linked to an objective";
  const zoneId = encodeZone({ kind: "plan", objectiveId: objective?.id ?? null });

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
      <header className="mb-2 flex items-start gap-3">
        <div className="w-44 shrink-0">
          <div className="flex items-center gap-1.5">
            <span
              aria-hidden
              className="inline-block h-2 w-2 rounded-full"
              style={{ backgroundColor: color }}
            />
            <h3 className="text-sm font-semibold text-slate-900">{name}</h3>
          </div>
          <p className="text-[11px] leading-tight text-slate-500">{description}</p>
        </div>
        <div className="flex-1 pt-1">
          <LaneAllocationBar
            color={color}
            actualPercent={actualPercent}
            targetPercent={targetPercent}
          />
        </div>
      </header>
      <DroppableZone zoneId={zoneId}>
        <SortableContext
          items={sorted.map((i) => i.id)}
          strategy={horizontalListSortingStrategy}
        >
          <div className="flex min-h-[64px] flex-wrap gap-2">
            {sorted.length === 0 ? (
              <div className="rounded border border-dashed border-slate-200 px-3 py-2 text-xs text-slate-400">
                Drop items here
              </div>
            ) : (
              sorted.map((item) => (
                <div key={item.id} className="w-56">
                  <SortableCard item={item} plan={plan} />
                </div>
              ))
            )}
          </div>
        </SortableContext>
      </DroppableZone>
    </section>
  );
}
