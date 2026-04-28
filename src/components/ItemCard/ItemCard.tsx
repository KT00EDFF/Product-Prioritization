import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { StickyNote } from "lucide-react";
import type { Item } from "../../types";
import {
  itemPoints,
  rangeFor,
} from "../../utils/sizing";
import { objectiveColor, objectiveName } from "../../utils/capacity";
import SizeBadge from "./SizeBadge";
import { usePlanStore } from "../../store/planStore";

interface Props {
  item: Item;
  inDeferred?: boolean;
  recentlyDeferred?: boolean;
  dragDisabled?: boolean;
}

export default function ItemCard({
  item,
  inDeferred,
  recentlyDeferred,
  dragDisabled,
}: Props) {
  const plan = usePlanStore((s) => s.plan);
  const resizeItem = usePlanStore((s) => s.resizeItem);
  const setExpandedItem = usePlanStore((s) => s.setExpandedItem);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: item.id,
    data: { type: "item", bucketId: item.bucketId },
    disabled: dragDisabled,
  });

  const points = itemPoints(item, plan);
  const range = rangeFor(points, plan.sizeRangeMultiplier);
  const color = objectiveColor(plan, item.objectiveId);

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  // Tooltip text for deferred items
  const deferredTooltip = inDeferred
    ? `${item.notes || "Deferred"}${
        item.notes ? "" : ""
      }\n\nReinstating would require deferring approximately ${points} points of other work.`
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={() => setExpandedItem(item.id)}
      title={deferredTooltip}
      data-item-id={item.id}
      className={`group relative flex min-h-[60px] cursor-grab items-center gap-2 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 pr-2 shadow-sm hover:shadow-md active:cursor-grabbing ${
        recentlyDeferred ? "animate-slide-out" : ""
      } ${inDeferred ? "opacity-90" : ""}`}
    >
      <div
        className="h-full w-1.5 self-stretch rounded-l-md"
        style={{ backgroundColor: color }}
        aria-hidden="true"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 py-2">
        <div className="flex items-center gap-1">
          <span
            className="truncate text-sm font-medium text-slate-900 dark:text-slate-100"
            title={item.title}
          >
            {item.title}
          </span>
          {item.notes && (
            <StickyNote
              size={12}
              className="shrink-0 text-slate-400"
              aria-label="Has notes"
            />
          )}
        </div>
        <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
          <span
            className="inline-flex items-center gap-1"
            title={objectiveName(plan, item.objectiveId)}
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: color }}
              aria-hidden="true"
            />
            <span className="truncate max-w-[120px]">
              {objectiveName(plan, item.objectiveId)}
            </span>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {points} pt ({range.low}–{range.high})
          </span>
        </div>
      </div>
      <div className="shrink-0">
        <SizeBadge
          size={item.size}
          onChange={(s) => resizeItem(item.id, s)}
          disabled={dragDisabled}
        />
      </div>
    </div>
  );
}
