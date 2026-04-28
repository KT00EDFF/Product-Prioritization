import { useDroppable } from "@dnd-kit/core";
import { SortableContext, horizontalListSortingStrategy } from "@dnd-kit/sortable";
import type { Item } from "../../types";
import ItemCard from "../ItemCard/ItemCard";
import MiniAllocationBar from "./MiniAllocationBar";

interface Props {
  laneId: string; // objective id, or UNCATEGORIZED
  bucketId: string;
  name: string;
  description: string;
  color: string;
  items: Item[];
  actualPercent: number;
  targetPercent: number;
  recentlyDeferredIds: string[];
  dragDisabled?: boolean;
}

export default function ObjectiveLane({
  laneId,
  bucketId,
  name,
  description,
  color,
  items,
  actualPercent,
  targetPercent,
  recentlyDeferredIds,
  dragDisabled,
}: Props) {
  // Each lane is its own droppable id so we can route drops by objective.
  const droppableId = `lane:${bucketId}:${laneId}`;
  const { setNodeRef, isOver } = useDroppable({
    id: droppableId,
    data: {
      type: "lane",
      bucketId,
      objectiveId: laneId === "__uncategorized__" ? null : laneId,
    },
  });

  return (
    <section className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-sm">
      <header className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-700 px-4 py-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span
              className="h-3 w-3 shrink-0 rounded-full"
              style={{ backgroundColor: color }}
              aria-hidden="true"
            />
            <h3 className="truncate text-base font-semibold text-slate-900 dark:text-slate-100">
              {name}
            </h3>
          </div>
          {description && (
            <p className="mt-0.5 truncate text-xs text-slate-500">
              {description}
            </p>
          )}
        </div>
        <div className="shrink-0">
          <MiniAllocationBar
            color={color}
            actualPercent={actualPercent}
            targetPercent={targetPercent}
          />
        </div>
      </header>
      <div
        ref={setNodeRef}
        className={`min-h-[88px] p-3 ${
          isOver ? "bg-slate-50 dark:bg-slate-800/40" : ""
        }`}
      >
        <SortableContext
          items={items.map((i) => i.id)}
          strategy={horizontalListSortingStrategy}
        >
          <div className="flex flex-wrap gap-2">
            {items.map((it) => (
              <div key={it.id} className="w-[280px] max-w-full">
                <ItemCard
                  item={it}
                  recentlyDeferred={recentlyDeferredIds.includes(it.id)}
                  dragDisabled={dragDisabled}
                />
              </div>
            ))}
            {items.length === 0 && (
              <p className="py-2 text-sm text-slate-400">
                Drop items here to assign to this objective.
              </p>
            )}
          </div>
        </SortableContext>
      </div>
    </section>
  );
}
