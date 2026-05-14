import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import type { Item, Plan } from "../../types";
import { SortableCard } from "../dnd/SortableCard";
import { DroppableZone } from "../dnd/DroppableZone";
import { encodeZone } from "../dnd/zones";

interface Props {
  plan: Plan;
  items: Item[];
}

export function Backlog({ plan, items }: Props) {
  const sorted = [...items].sort((a, b) => a.position - b.position);
  const zoneId = encodeZone({ kind: "backlog" });
  return (
    <aside className="flex h-full w-64 shrink-0 flex-col rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
      <header className="mb-2 flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          Backlog
        </h2>
        <span className="text-xs text-slate-400">{sorted.length}</span>
      </header>
      <DroppableZone zoneId={zoneId} className="flex-1">
        <SortableContext
          items={sorted.map((i) => i.id)}
          strategy={verticalListSortingStrategy}
        >
          <div className="flex min-h-[60px] flex-col gap-2 overflow-y-auto">
            {sorted.length === 0 ? (
              <p className="text-xs text-slate-400">Drop items here</p>
            ) : (
              sorted.map((item) => (
                <SortableCard key={item.id} item={item} plan={plan} />
              ))
            )}
          </div>
        </SortableContext>
      </DroppableZone>
    </aside>
  );
}
