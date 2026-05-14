import { useState } from "react";
import { StickyNote } from "lucide-react";
import type { Item, Plan } from "../../types";
import { pointsFor } from "../../utils/sizing";
import { objectiveById } from "../../utils/capacity";
import { SizeBadge } from "./SizeBadge";
import { ConsequenceTooltip } from "./ConsequenceTooltip";
import { usePlanStore } from "../../store/planStore";

interface Props {
  item: Item;
  plan: Plan;
  compact?: boolean;
  editable?: boolean;
}

export function ItemCard({ item, plan, compact = false, editable = true }: Props) {
  const [expanded, setExpanded] = useState(false);
  const resizeItem = usePlanStore((s) => s.resizeItem);
  const objective = objectiveById(plan, item.objectiveId);
  const stripeColor = objective?.color ?? "#cbd5e1";
  const points = pointsFor(item.size, plan);

  return (
    <div
      className={`group relative flex flex-col rounded-md border border-slate-200 bg-white shadow-sm transition hover:shadow ${
        compact ? "min-h-[60px]" : ""
      }`}
    >
      <span
        aria-hidden
        className="absolute left-0 top-0 h-full w-1 rounded-l-md"
        style={{ backgroundColor: stripeColor }}
      />
      <button
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-start gap-2 px-2 py-2 pl-3 text-left"
      >
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-medium text-slate-900" title={item.title}>
            {item.title}
          </div>
          <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
            {objective && (
              <span className="truncate" title={objective.name}>
                {objective.name}
              </span>
            )}
            {item.notes && (
              <StickyNote size={12} className="shrink-0" aria-label="Has notes" />
            )}
          </div>
        </div>
        <div onClick={(e) => e.stopPropagation()}>
          <SizeBadge
            size={item.size}
            points={points}
            onChange={editable ? (s) => resizeItem(item.id, s) : undefined}
          />
        </div>
      </button>
      {expanded && (item.description || item.notes) && (
        <div className="border-t border-slate-100 px-3 py-2 text-xs text-slate-600">
          {item.description && <p className="whitespace-pre-wrap">{item.description}</p>}
          {item.notes && (
            <p className="mt-1 whitespace-pre-wrap text-slate-500">{item.notes}</p>
          )}
        </div>
      )}
      <ConsequenceTooltip item={item} plan={plan} />
    </div>
  );
}
