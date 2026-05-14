import type { Item, Plan } from "../types";
import { capacitySegments, committedItems, laneAllocations } from "./capacity";
import { pointsFor } from "./sizing";

export interface DeferralCandidates {
  /** The minimum set of items that, if deferred, frees enough capacity for the incoming item. */
  items: Item[];
  /** Points that would be freed by deferring the returned set. */
  freedPoints: number;
  /** Points needed to make room (incoming - current headroom). */
  neededPoints: number;
}

/**
 * Find the items to defer to make room for incomingPoints in the plan.
 * Strategy (resolved from spec ambiguity):
 *   1. Lanes that are over their target allocation first. Uncategorized is always "over".
 *   2. Within each lane, highest position (lowest priority) first.
 *   3. Greedy take until freed >= needed.
 *
 * The incoming item is NOT yet in the plan when this is called.
 */
export function findDeferralCandidates(
  plan: Plan,
  incomingPoints: number
): DeferralCandidates {
  const { featurePoints } = capacitySegments(plan);
  const committed = committedItems(plan);
  const currentNominal = committed.reduce(
    (sum, i) => sum + pointsFor(i.size, plan),
    0
  );
  const headroom = featurePoints - currentNominal;
  const needed = Math.max(0, incomingPoints - headroom);

  if (needed <= 0) {
    return { items: [], freedPoints: 0, neededPoints: 0 };
  }

  const lanes = laneAllocations(plan);
  const laneOrder = new Map<string | null, number>();
  const sortedLanes = [...lanes].sort((a, b) => {
    if (a.overAllocated !== b.overAllocated) return a.overAllocated ? -1 : 1;
    const aGap = a.actualPercent - a.targetPercent;
    const bGap = b.actualPercent - b.targetPercent;
    return bGap - aGap;
  });
  sortedLanes.forEach((lane, idx) => laneOrder.set(lane.objectiveId, idx));

  const orderedItems = [...committed].sort((a, b) => {
    const aLane = laneOrder.get(a.objectiveId) ?? Number.MAX_SAFE_INTEGER;
    const bLane = laneOrder.get(b.objectiveId) ?? Number.MAX_SAFE_INTEGER;
    if (aLane !== bLane) return aLane - bLane;
    return b.position - a.position;
  });

  const picked: Item[] = [];
  let freed = 0;
  for (const item of orderedItems) {
    if (freed >= needed) break;
    picked.push(item);
    freed += pointsFor(item.size, plan);
  }

  return { items: picked, freedPoints: freed, neededPoints: needed };
}
