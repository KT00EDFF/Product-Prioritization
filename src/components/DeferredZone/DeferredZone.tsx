import { useDroppable } from "@dnd-kit/core";
import { SortableContext, horizontalListSortingStrategy } from "@dnd-kit/sortable";
import {
  selectDeferredItems,
  usePlanStore,
} from "../../store/planStore";
import { deferredBucketId } from "../../utils/capacity";
import ItemCard from "../ItemCard/ItemCard";

interface Props {
  dragDisabled?: boolean;
}

export default function DeferredZone({ dragDisabled }: Props) {
  const plan = usePlanStore((s) => s.plan);
  const items = usePlanStore(selectDeferredItems);
  const bucketId = deferredBucketId(plan);

  const { setNodeRef, isOver } = useDroppable({
    id: bucketId,
    data: { type: "bucket", bucketType: "deferred", bucketId },
  });

  return (
    <section className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60">
      <header className="flex items-center justify-between px-4 py-2">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
          Deferred
        </h2>
        <span className="text-xs text-slate-500">{items.length}</span>
      </header>
      <div
        ref={setNodeRef}
        className={`min-h-[80px] px-3 pb-3 ${
          isOver ? "bg-slate-100 dark:bg-slate-800/60" : ""
        }`}
      >
        <SortableContext
          items={items.map((i) => i.id)}
          strategy={horizontalListSortingStrategy}
        >
          <div className="flex flex-wrap gap-2">
            {items.map((it) => (
              <div key={it.id} className="w-[280px] max-w-full">
                <ItemCard item={it} inDeferred dragDisabled={dragDisabled} />
              </div>
            ))}
            {items.length === 0 && (
              <p className="py-2 text-sm text-slate-400">
                Items pushed out of the plan land here. Hover them later to see why.
              </p>
            )}
          </div>
        </SortableContext>
      </div>
    </section>
  );
}
