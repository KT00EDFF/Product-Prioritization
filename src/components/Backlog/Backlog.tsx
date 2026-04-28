import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { useState } from "react";
import { Plus } from "lucide-react";
import {
  selectBacklogItems,
  usePlanStore,
} from "../../store/planStore";
import { backlogBucketId } from "../../utils/capacity";
import ItemCard from "../ItemCard/ItemCard";

interface Props {
  dragDisabled?: boolean;
}

export default function Backlog({ dragDisabled }: Props) {
  const plan = usePlanStore((s) => s.plan);
  const items = usePlanStore(selectBacklogItems);
  const addItem = usePlanStore((s) => s.addItem);

  const bucketId = backlogBucketId(plan);
  const { setNodeRef, isOver } = useDroppable({
    id: bucketId,
    data: { type: "bucket", bucketType: "backlog", bucketId },
  });

  const [draftTitle, setDraftTitle] = useState("");

  return (
    <aside className="flex h-full flex-col rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-sm">
      <header className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 px-4 py-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200">
          Backlog
        </h2>
        <span className="text-xs text-slate-500">{items.length}</span>
      </header>
      <div
        ref={setNodeRef}
        className={`flex flex-1 flex-col gap-2 overflow-y-auto p-3 ${
          isOver ? "bg-slate-50 dark:bg-slate-800/40" : ""
        }`}
      >
        <SortableContext
          items={items.map((i) => i.id)}
          strategy={verticalListSortingStrategy}
        >
          {items.map((it) => (
            <ItemCard key={it.id} item={it} dragDisabled={dragDisabled} />
          ))}
        </SortableContext>
        {items.length === 0 && (
          <p className="py-8 text-center text-sm text-slate-400">
            Empty. Add an idea below.
          </p>
        )}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const t = draftTitle.trim();
          if (!t) return;
          addItem({ title: t, bucketId, size: "M" });
          setDraftTitle("");
        }}
        className="presentation-hide flex gap-2 border-t border-slate-200 dark:border-slate-700 p-3"
      >
        <input
          value={draftTitle}
          onChange={(e) => setDraftTitle(e.target.value)}
          placeholder="New item..."
          className="flex-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1 rounded-md bg-slate-800 dark:bg-slate-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-700 dark:hover:bg-slate-600"
        >
          <Plus size={14} /> Add
        </button>
      </form>
    </aside>
  );
}
