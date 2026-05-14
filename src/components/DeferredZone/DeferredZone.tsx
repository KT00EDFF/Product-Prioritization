import { SortableContext, horizontalListSortingStrategy } from "@dnd-kit/sortable";
import type { Item, Plan } from "../../types";
import { SortableCard } from "../dnd/SortableCard";
import { DroppableZone } from "../dnd/DroppableZone";
import { encodeZone } from "../dnd/zones";

interface Props {
  plan: Plan;
  items: Item[];
}

export function DeferredZone({ plan, items }: Props) {
  const zoneId = encodeZone({ kind: "deferred" });
  return (
    <section className="rounded-lg border border-slate-200 bg-slate-50 p-3 shadow-sm">
      <header className="mb-2 flex items-center gap-2">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          Deferred
        </h2>
        <span className="text-xs text-slate-400">{items.length}</span>
      </header>
      <DroppableZone zoneId={zoneId}>
        <SortableContext
          items={items.map((i) => i.id)}
          strategy={horizontalListSortingStrategy}
        >
          <div className="flex min-h-[64px] flex-wrap gap-2">
            {items.length === 0 ? (
              <p className="text-xs text-slate-400">
                Nothing deferred yet. When something doesn't fit, it lands here.
              </p>
            ) : (
              items.map((item) => (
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
