import type { Item, Plan } from "../../types";
import { capacitySegments, committedNominalPoints } from "../../utils/capacity";
import { pointsFor } from "../../utils/sizing";

interface Props {
  item: Item;
  plan: Plan;
}

/**
 * Hover tooltip for items in the Deferred bucket. The copy is the product —
 * see spec.md §F6 and the implementer note: "Spend disproportionate effort on the wording."
 */
export function ConsequenceTooltip({ item, plan }: Props) {
  if (item.bucketId !== "deferred") return null;

  const lines = buildLines(item, plan);
  if (lines.length === 0) return null;

  return (
    <div
      role="tooltip"
      className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 hidden w-72 -translate-x-1/2 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs leading-relaxed text-slate-700 shadow-lg group-hover:block group-focus-within:block"
    >
      {lines.map((line, idx) => (
        <p key={idx} className={idx > 0 ? "mt-1.5" : ""}>
          {line}
        </p>
      ))}
    </div>
  );
}

function buildLines(item: Item, plan: Plan): React.ReactNode[] {
  const lines: React.ReactNode[] = [];

  // Line 1: when and why
  const date = item.deferredAt ? formatDate(item.deferredAt) : null;
  const displacer = item.displacedBy
    ? plan.items.find((i) => i.id === item.displacedBy)
    : undefined;
  if (date && displacer) {
    lines.push(
      <>
        <span className="font-medium text-slate-900">Deferred {date}</span> to make
        room for{" "}
        <span className="font-medium text-slate-900">"{displacer.title}"</span>.
      </>
    );
  } else if (date) {
    lines.push(
      <>
        <span className="font-medium text-slate-900">Deferred {date}</span>.
      </>
    );
  } else if (displacer) {
    lines.push(
      <>
        Deferred to make room for{" "}
        <span className="font-medium text-slate-900">"{displacer.title}"</span>.
      </>
    );
  }

  // Line 2: cost of reinstating
  const { featurePoints } = capacitySegments(plan);
  const currentCommitted = committedNominalPoints(plan);
  const itemPoints = pointsFor(item.size, plan);
  const projected = currentCommitted + itemPoints;
  const deficit = projected - featurePoints;
  if (deficit > 0) {
    lines.push(
      <span className="text-slate-600">
        If reinstated, would require deferring{" "}
        <span className="font-semibold text-rose-700">{deficit.toFixed(0)} pts</span>{" "}
        of other work.
      </span>
    );
  } else {
    lines.push(
      <span className="text-emerald-700">
        Capacity allows this back without trade-offs.
      </span>
    );
  }

  return lines;
}

function formatDate(timestamp: number): string {
  const d = new Date(timestamp);
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
